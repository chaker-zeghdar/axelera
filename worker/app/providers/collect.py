"""Collect TikTok videos and Meta ads through Apify, parsed exactly like the Product Finder
(pf/tiktok.py, pf/meta_ads.py). Runs are started asynchronously and polled, because an
index run can last longer than Apify's 5-minute run-sync limit."""
import asyncio
import time
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
from urllib.parse import quote

import httpx

from ..config import get_settings
from .base import ProviderError

API = "https://api.apify.com/v2"
TIKTOK_ACTOR = "clockworks~tiktok-scraper"
META_ACTOR = "apify~facebook-ads-scraper"
POLL_S = 10
MAX_RUN_S = 60 * 60


def _auth() -> dict:
    return {"token": get_settings().apify_token.get_secret_value()}


async def run_and_fetch(actor: str, body: dict, on_start: Callable[[str], Awaitable[None]] | None = None
                        ) -> tuple[list[dict], float | None]:
    """Start an actor run, wait for it, return (dataset items, real cost in USD if Apify reports it)."""
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(f"{API}/acts/{actor}/runs", params=_auth(), json=body)
            r.raise_for_status()
            run = r.json()["data"]
            if on_start:
                await on_start(run["id"])
            started = time.monotonic()
            while run["status"] in ("READY", "RUNNING"):
                if time.monotonic() - started > MAX_RUN_S:
                    raise ProviderError("apify", "The collection took too long.")
                await asyncio.sleep(POLL_S)
                r = await client.get(f"{API}/actor-runs/{run['id']}", params=_auth())
                r.raise_for_status()
                run = r.json()["data"]
            if run["status"] != "SUCCEEDED":
                raise ProviderError("apify", f"The collection ended with status {run['status'].lower()}.")
            r = await client.get(f"{API}/datasets/{run['defaultDatasetId']}/items",
                                 params={**_auth(), "clean": "true"}, timeout=180)
            r.raise_for_status()
            items = [x for x in r.json() if isinstance(x, dict)]
            # usageTotalUsd can lag a few seconds behind the end of the run
            cost = run.get("usageTotalUsd")
            if not cost:
                await asyncio.sleep(5)
                r = await client.get(f"{API}/actor-runs/{run['id']}", params=_auth())
                if r.is_success:
                    cost = r.json()["data"].get("usageTotalUsd")
            return items, (float(cost) if cost else None)
    except httpx.HTTPError as e:  # never echo request URLs: they hold the token
        raise ProviderError("apify") from e


# ---------------------------------------------------------------- TikTok (pf/tiktok.py)

def tiktok_body(hashtags, keywords, profiles, per_source) -> dict:
    return {
        "hashtags": [h.lstrip("#") for h in hashtags],
        "searchQueries": list(keywords),
        "profiles": [p.lstrip("@") for p in profiles],
        "resultsPerPage": per_source,
        "shouldDownloadVideos": False,
        "shouldDownloadCovers": False,
    }


def parse_tiktok(items: list[dict]) -> list[dict]:
    videos = []
    for it in items:
        url = it.get("webVideoUrl") or it.get("submittedVideoUrl")
        if not url:
            continue
        meta = it.get("videoMeta") or {}
        author = it.get("authorMeta") or {}
        videos.append({
            "id": str(it.get("id") or url),
            "source": "tiktok",
            "url": url,
            "cover": meta.get("originalCoverUrl") or meta.get("coverUrl"),
            "author": author.get("name") or author.get("nickName") or "",
            "text": (it.get("text") or "")[:300],
            "plays": it.get("playCount") or 0,
            "created": it.get("createTimeISO") or "",
            "videoId": str(it.get("id") or ""),
            "fullText": (it.get("text") or "")[:2000],
            "likes": it.get("diggCount"),
            "comments": it.get("commentCount"),
            "shares": it.get("shareCount"),
            "saves": it.get("collectCount"),
            "hashtags": [h.get("name") for h in (it.get("hashtags") or []) if h.get("name")][:30],
            "music": ((it.get("musicMeta") or {}).get("musicName") or "")[:120],
            "duration": meta.get("duration"),
            "authorName": author.get("nickName") or "",
            "authorFans": author.get("fans"),
            "authorAvatar": author.get("avatar"),
        })
    return videos


# ---------------------------------------------------------------- Meta Ad Library (pf/meta_ads.py)

def library_url(keyword: str, country: str = "ALL", active: str = "all") -> str:
    return ("https://www.facebook.com/ads/library/?active_status=" + active +
            "&ad_type=all&country=" + country + "&q=" + quote(keyword) +
            "&search_type=keyword_unordered&media_type=all")


def meta_body(keywords, per_keyword, country="ALL", active="all") -> dict:
    return {"startUrls": [{"url": library_url(k, country, active)} for k in keywords], "resultsLimit": per_keyword}


def parse_meta_ad(it: dict) -> dict | None:
    ad_id = str(it.get("adArchiveID") or it.get("adArchiveId") or "")
    snap = it.get("snapshot") or {}
    if not ad_id:
        return None
    videos, images = [], []
    for v in (snap.get("videos") or []) + (snap.get("extraVideos") or []):
        videos.append({"video": v.get("videoSdUrl") or v.get("videoHdUrl"), "preview": v.get("videoPreviewImageUrl")})
    for c in snap.get("cards") or []:
        if c.get("videoSdUrl") or c.get("videoHdUrl"):
            videos.append({"video": c.get("videoSdUrl") or c.get("videoHdUrl"), "preview": c.get("videoPreviewImageUrl")})
        elif c.get("originalImageUrl") or c.get("resizedImageUrl"):
            images.append(c.get("resizedImageUrl") or c.get("originalImageUrl"))
    for im in (snap.get("images") or []) + (snap.get("extraImages") or []):
        u = im.get("resizedImageUrl") or im.get("originalImageUrl") if isinstance(im, dict) else im
        if u:
            images.append(u)

    def clean(x):  # dynamic ads carry template placeholders like {{product.name}}
        x = (x or "").strip()
        return "" if "{{" in x else x

    body = snap.get("body") or {}
    text = clean(body.get("text") if isinstance(body, dict) else str(body))
    cards = []
    for c in snap.get("cards") or []:
        cards.append({k: clean(c.get(k)) for k in ("title", "body", "linkDescription", "ctaText")} | {
            "link": c.get("linkUrl") or "",
            "image": c.get("resizedImageUrl") or c.get("originalImageUrl") or c.get("videoPreviewImageUrl"),
            "video": c.get("videoSdUrl") or c.get("videoHdUrl")})
    if not text:
        text = next((c["body"] for c in cards if c["body"]), "")
    countries = it.get("targetedOrReachedCountries") or []
    if not countries and snap.get("countryIsoCode"):
        countries = [snap["countryIsoCode"]]
    start = it.get("startDate")
    end = it.get("endDate") if not it.get("isActive") else None
    days = int(((end or time.time()) - start) // 86400) + 1 if start else None
    return {
        "id": "meta_" + ad_id,
        "source": "meta",
        "url": f"https://www.facebook.com/ads/library/?id={ad_id}",
        "cover": (videos[0]["preview"] if videos else None) or (images[0] if images else None),
        "videos": [v["video"] for v in videos if v["video"]][:2],
        "images": images[:4],
        "author": it.get("pageName") or snap.get("pageName") or "",
        "text": (text or "")[:300],
        "plays": 0,
        "created": datetime.fromtimestamp(start, timezone.utc).date().isoformat() if start else "",
        "active": bool(it.get("isActive")),
        "days": days,
        "platforms": it.get("publisherPlatform") or [],
        "link": snap.get("linkUrl") or "",
        "adId": ad_id,
        "fullText": (text or "")[:3000],
        "title": clean(snap.get("title")),
        "caption": clean(snap.get("caption")),
        "linkDescription": clean(snap.get("linkDescription")),
        "cta": clean(snap.get("ctaText")),
        "format": snap.get("displayFormat") or "",
        "pageLikes": snap.get("pageLikeCount"),
        "pageAvatar": snap.get("pageProfilePictureUrl"),
        "pageUrl": snap.get("pageProfileUri") or "",
        "countries": countries,
        "endDate": datetime.fromtimestamp(it["endDate"], timezone.utc).date().isoformat() if it.get("endDate") else "",
        "cards": cards[:10],
        "mediaVideos": videos[:3],
        "mediaImages": images[:10],
    }


def parse_meta(items: list[dict], country: str) -> list[dict]:
    ads = [a for a in (parse_meta_ad(it) for it in items) if a]
    for a in ads:
        a["market"] = country  # which country's Ad Library was searched (ALL, DZ, FR…)
    return ads
