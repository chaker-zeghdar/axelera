"""Product Finder records (the dicts pf/tiktok.py and pf/meta_ads.py produce) → table rows.
Used by the one-time migration and by index jobs, so both store items the same way."""
import json
import math
from datetime import date, datetime


def media_name(path: str | None) -> str | None:
    """'/media/abc.jpg' → 'abc.jpg' (the Storage path inside the bucket)."""
    if not path or not path.startswith("/media/"):
        return None
    return path.removeprefix("/media/")


def _date(s):
    if not s:
        return None
    try:
        return date.fromisoformat(str(s)[:10])
    except ValueError:
        return None


def _ts(s):
    if not s:
        return None
    s = str(s)
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")) if "T" in s else datetime.fromisoformat(s[:10] + "T00:00:00+00:00")
    except ValueError:
        return None


def _int(x):
    try:
        return None if x is None or x == "" else int(x)
    except (TypeError, ValueError):
        return None


def _num(x):
    try:
        f = float(x)
        return None if math.isnan(f) else f
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------- mapping to rows

def item_row(v: dict) -> tuple:
    source = v.get("source") or "tiktok"   # old TikTok records have no "source" key
    return (
        v["id"], source, v.get("url") or "", v.get("author"),
        v.get("fullText") or v.get("text"), v.get("cover"),
        _int(v.get("plays")) or 0, _ts(v.get("created")), json.dumps(v, ensure_ascii=False),
    )


def tiktok_row(v: dict) -> tuple:
    return (
        v["id"], v.get("videoId"), _int(v.get("likes")), _int(v.get("comments")),
        _int(v.get("shares")), _int(v.get("saves")), _int(v.get("duration")),
        v.get("hashtags") or None, v.get("music"), v.get("authorName"),
        _int(v.get("authorFans")), v.get("authorAvatar"),
    )


def meta_row(v: dict) -> tuple:
    countries = list(v.get("countries") or [])
    # Ads indexed with an Ad Library country filter (market = DZ…) did run there.
    market = v.get("market")
    if market and market != "ALL" and market not in countries:
        countries.append(market)
    saved = v.get("saved") or {}
    cards = [
        {**{k: c.get(k) for k in ("title", "body", "link", "linkDescription", "ctaText")},
         "image_path": media_name(c.get("image"))}
        for c in saved.get("cards") or []
    ]
    return (
        v["id"], v.get("adId"), v.get("active"), _date(v.get("created")), _date(v.get("endDate")),
        _int(v.get("days")), v.get("platforms") or None, countries or None, v.get("cta"),
        v.get("title") or None, v.get("caption") or None, v.get("linkDescription") or None,
        v.get("link"), v.get("format"), v.get("pageUrl"), _int(v.get("pageLikes")),
        v.get("pageAvatar"), json.dumps(cards, ensure_ascii=False) if cards else None,
        market or "ALL",
    )
