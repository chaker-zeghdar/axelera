"""Index jobs (admin): collect TikTok videos or Meta ads with Apify, take frames, embed them,
store items + details + media + frames. The Product Finder's pipeline (pf/indexer.py), with
files going to Supabase Storage and rows to Postgres. One job at a time."""
import asyncio
import hashlib
import logging

from .. import budget, db, storage
from ..providers import collect, frames, jina
from ..providers.base import ProviderError
from ..rows import item_row, meta_row, tiktok_row

log = logging.getLogger("worker")
ITEM_CONCURRENCY = 4
# Measured Apify prices (Product Finder notes), used only if Apify doesn't report the run's cost.
EST_PER_ITEM = {"tiktok": 0.0037, "meta": 0.006}
MAX_AD_VIDEOS, MAX_AD_IMAGES, MAX_CARDS = 2, 6, 10

_sems: dict[int, asyncio.Semaphore] = {}


def _job_sem() -> asyncio.Semaphore:
    return _sems.setdefault(id(asyncio.get_running_loop()), asyncio.Semaphore(1))


def media_file_name(url: str, ext: str) -> str:
    """Same naming as the Product Finder's media folder: sha1 of the URL without its query."""
    return hashlib.sha1(url.split("?")[0].encode()).hexdigest()[:20] + ext


def prepare_item(v: dict) -> tuple[dict, list[tuple[float | None, bytes]], list[dict]]:
    """Blocking: frames to embed, and (Meta) media files to keep. → (record, frames, files)."""
    rows: list[tuple[float | None, bytes]] = []
    files: list[dict] = []  # {kind, url, name, data}
    cover = frames.image_frame(v.get("cover"))
    if cover:
        rows.append((0, cover))
    if v.get("source") != "meta":
        rows += frames.tiktok_frames(v["url"])
        return v, rows, files

    def keep(kind, url, ext, limit):
        if not url:
            return None
        data = frames.download(url, limit)
        if not data:
            return None
        name = media_file_name(url, ext)
        files.append({"kind": kind, "url": url, "name": name, "data": data})
        return name

    saved = {"videos": [], "images": [], "cards": []}
    for i, m in enumerate((v.get("mediaVideos") or [])[:MAX_AD_VIDEOS]):
        name = keep("video", m.get("video"), ".mp4", frames.MAX_VIDEO_BYTES)
        if not name:
            continue
        poster = keep("poster", m.get("preview"), ".jpg", frames.MAX_IMAGE_BYTES)
        saved["videos"].append({"src": f"/media/{name}", "poster": f"/media/{poster}" if poster else None})
        if i == 0:  # frames from the first video, as before
            rows += frames.mp4_frames(files[-2 if poster else -1]["data"])
    for u in (v.get("mediaImages") or [])[:MAX_AD_IMAGES]:
        name = keep("image", u, ".jpg", frames.MAX_IMAGE_BYTES)
        if name:
            saved["images"].append(f"/media/{name}")
    for u in v.get("images") or []:  # ad images are frames too (t = NULL)
        f = frames.image_frame(u)
        if f:
            rows.append((None, f))
    for c in (v.get("cards") or [])[:MAX_CARDS]:
        name = keep("card_image", c.get("image"), ".jpg", frames.MAX_IMAGE_BYTES)
        saved["cards"].append({**{k: c.get(k) for k in ("title", "body", "linkDescription", "ctaText", "link")},
                               "image": f"/media/{name}" if name else None})
    record = {k: x for k, x in v.items() if k not in ("videos", "images", "mediaVideos", "mediaImages", "cards")}
    record["saved"] = saved
    return record, rows, files


ITEM_SQL = """insert into items (id, source, url, author, text, cover_url, plays, created, raw, index_job_id)
              values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict (id) do nothing returning id"""
TIKTOK_SQL = """insert into tiktok_details (item_id, video_id, likes, comments, shares, saves, duration_s,
                hashtags, music, author_name, author_fans, author_avatar)
                values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict (item_id) do nothing"""
META_SQL = """insert into meta_ad_details (item_id, ad_archive_id, is_active, start_date, end_date,
              days_running, platforms, countries, cta, title, caption, link_description, landing_url,
              display_format, page_url, page_likes, page_avatar, cards, market)
              values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing"""


async def store_item(job_id: int, record: dict, rows, files, vecs) -> bool:
    """Upload thumbs + media, then write everything in one transaction. False if it already existed."""
    thumbs = []
    for j, (_t, jpg) in enumerate(rows):
        name = f"{record['id']}_{j}.jpg"
        await storage.upload("thumbs", name, jpg)
        thumbs.append(name)
    seen = set()
    for f in files:
        if f["name"] not in seen:
            seen.add(f["name"])
            await storage.upload("ad-media", f["name"], f["data"],
                                 "video/mp4" if f["name"].endswith(".mp4") else "image/jpeg")
    async with db.transaction() as conn:
        cur = await conn.execute(ITEM_SQL, (*item_row(record), job_id))
        if not await cur.fetchone():
            return False
        if record["source"] == "meta":
            await conn.execute(META_SQL, meta_row(record))
            for pos, f in enumerate(files):
                await conn.execute(
                    "insert into ad_media (item_id, kind, original_url, stored_path, bytes, position) "
                    "values (%s, %s, %s, %s, %s, %s)",
                    (record["id"], f["kind"], f["url"][:2000], f["name"], len(f["data"]), pos))
        else:
            await conn.execute(TIKTOK_SQL, tiktok_row(record))
        async with conn.cursor() as c:
            await c.executemany(
                "insert into frames (item_id, t_seconds, thumb_path, embedding) values (%s, %s, %s, %s::extensions.vector)",
                [(record["id"], t, thumb, "[" + ",".join(f"{x:.7g}" for x in vec) + "]")
                 for (t, _), thumb, vec in zip(rows, thumbs, vecs)])
    return True


async def _update(job_id: int, **cols) -> None:
    sets = ", ".join(f"{k} = %s" for k in cols)
    await db.execute(f"update index_jobs set {sets} where id = %s", *cols.values(), job_id)


async def collect_records(job: dict) -> tuple[list[dict], float | None]:
    async def started(run_id):
        await _update(job["id"], apify_run_id=run_id)

    n = job["per_source"] or 30
    if job["source"] == "tiktok":
        items, cost = await collect.run_and_fetch(
            collect.TIKTOK_ACTOR, collect.tiktok_body(job["hashtags"], job["keywords"], job["profiles"], n), started)
        return collect.parse_tiktok(items), cost
    country = (job["country"] or "ALL").upper()
    items, cost = await collect.run_and_fetch(collect.META_ACTOR, collect.meta_body(job["keywords"], n, country), started)
    return collect.parse_meta(items, country), cost


async def run(job_id: int, user_id: str) -> None:
    async with _job_sem():
        await _run(job_id, user_id)


async def _run(job_id: int, user_id: str) -> None:
    job = await db.fetchone("select * from index_jobs where id = %s", job_id)
    if not job:
        return
    await db.execute("update index_jobs set status = 'running', started_at = now(), error = null where id = %s",
                     job_id)
    jina_cost, counts = 0.0, {"added": 0, "skipped": 0}
    try:
        records, apify_cost = await collect_records(job)
        unique = list({r["id"]: r for r in records}.values())
        n = len(unique)
        await budget.log_usage(user_id, "apify", f"index_{job['source']}",
                               apify_cost if apify_cost is not None else EST_PER_ITEM[job["source"]] * n,
                               units=n, ref=f"index_job:{job_id}")
        known = {r["id"] for r in await db.fetchall("select id from items where id = any(%s)", [r["id"] for r in unique])}
        new = [r for r in unique if r["id"] not in known]
        counts["skipped"] = len(unique) - len(new)
        await _update(job_id, found=n, skipped=counts["skipped"])
        sem = asyncio.Semaphore(ITEM_CONCURRENCY)

        async def one(v):
            nonlocal jina_cost
            async with sem:
                try:
                    record, rows, files = await asyncio.to_thread(prepare_item, v)
                    if not rows:
                        counts["skipped"] += 1
                        return
                    vecs, _tokens, cost = await jina.embed_prepared([jpg for _, jpg in rows])
                    jina_cost += cost
                    counts["added" if await store_item(job_id, record, rows, files, vecs) else "skipped"] += 1
                except Exception as e:
                    counts["skipped"] += 1
                    log.error("index item skipped", extra={"job": f"index:{job_id}", "err": type(e).__name__})
                if (counts["added"] + counts["skipped"]) % 5 == 0:
                    await _update(job_id, added=counts["added"], skipped=counts["skipped"])

        await asyncio.gather(*(one(v) for v in new))
        await db.execute("update index_jobs set status = 'done', added = %s, skipped = %s, finished_at = now() "
                         "where id = %s", counts["added"], counts["skipped"], job_id)
        await db.execute("analyze public.frames")
        log.info("index job done", extra={"job": f"index:{job_id} found {n} added {counts['added']}",
                                          "cost_usd": apify_cost})
    except ProviderError as e:
        await db.execute("update index_jobs set status = 'failed', error = %s, finished_at = now(), added = %s, "
                         "skipped = %s where id = %s", e.message, counts["added"], counts["skipped"], job_id)
    except Exception as e:
        log.error("index job failed", extra={"job": f"index:{job_id}", "err": type(e).__name__})
        await db.execute("update index_jobs set status = 'failed', error = %s, finished_at = now() where id = %s",
                         "Something went wrong. Please try again.", job_id)
    finally:
        if jina_cost:
            await budget.log_usage(user_id, "jina", "embed", jina_cost, units=counts["added"], ref=f"index_job:{job_id}")


async def reset_stuck() -> int:
    rows = await db.fetchall(
        "update index_jobs set status = 'failed', error = 'Interrupted, please retry', finished_at = now() "
        "where status in ('queued', 'running') and created_at < now() - interval '10 minutes' returning id")
    return len(rows)
