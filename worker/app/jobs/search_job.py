"""Photo search (SUPABASE_WORKFLOW.md §4.1): embed the uploaded photo, match frames, store results.
Status changes on the searches row reach the browser through Realtime."""
import logging

from .. import budget, db, storage
from ..providers import jina
from ..providers.base import ProviderError

log = logging.getLogger("worker")
MATCH_COUNT, CANDIDATES = 30, 300
UPLOAD_BUCKET = "search-uploads"


async def set_status(search_id: int, status: str, error: str | None = None) -> None:
    await db.execute("update searches set status = %s, error = %s where id = %s", status, error, search_id)


async def cached_source(search: dict) -> int | None:
    """Id of an earlier finished search of the same photo and filters, if any."""
    row = await db.fetchone(
        "select id from searches where image_hash = %s and source_filter = %s "
        "and market is not distinct from %s and status = 'done' and id <> %s "
        "and embedding is not null order by id desc limit 1",
        search["image_hash"], search["source_filter"], search["market"], search["id"],
    )
    return row["id"] if row else None


async def copy_results(src: int, dst: int) -> None:
    async with db.transaction() as conn:
        await conn.execute("update searches set embedding = (select embedding from searches where id = %s) "
                           "where id = %s", (src, dst))
        await conn.execute("delete from search_results where search_id = %s", (dst,))
        await conn.execute(
            "insert into search_results (search_id, item_id, rank, score, best_frame_id, verified) "
            "select %s, item_id, rank, score, best_frame_id, verified from search_results where search_id = %s",
            (dst, src))
        await conn.execute("update searches set status = 'done', error = null where id = %s", (dst,))


async def run(search_id: int, user_id: str) -> None:
    try:
        search = await db.fetchone(
            "select id, image_hash, image_path, source_filter, market from searches where id = %s", search_id)
        if not search:
            return
        await set_status(search_id, "running")

        src = await cached_source(search)
        if src:
            await copy_results(src, search_id)
            log.info("search done (cache)", extra={"user_id": user_id, "job": f"search:{search_id}", "cost_usd": 0})
            return

        if not search["image_path"]:
            await set_status(search_id, "failed", "The photo is missing. Please upload it again.")
            return
        try:
            image = await storage.download(UPLOAD_BUCKET, search["image_path"])
        except Exception:
            await set_status(search_id, "failed", "The photo could not be read. Please upload it again.")
            return

        vec, tokens, cost = await jina.embed_image(image)
        await budget.log_usage(user_id, "jina", "embed", cost, units=tokens, ref=f"search:{search_id}")
        literal = "[" + ",".join(f"{x:.7g}" for x in vec) + "]"

        async with db.transaction() as conn:
            await conn.execute("update searches set embedding = %s::extensions.vector where id = %s",
                               (literal, search_id))
            cur = await conn.execute(
                "select item_id, frame_id, score from match_frames(%s::extensions.vector, %s, %s, %s, %s)",
                (literal, search["source_filter"], MATCH_COUNT, CANDIDATES, search["market"]))
            matches = await cur.fetchall()
            await conn.execute("delete from search_results where search_id = %s", (search_id,))
            async with conn.cursor() as c:
                await c.executemany(
                    "insert into search_results (search_id, item_id, rank, score, best_frame_id) "
                    "values (%s, %s, %s, %s, %s)",
                    [(search_id, m["item_id"], rank, m["score"], m["frame_id"]) for rank, m in enumerate(matches, 1)])
            await conn.execute("update searches set status = 'done', error = null where id = %s", (search_id,))
        log.info("search done", extra={"user_id": user_id, "job": f"search:{search_id}", "cost_usd": cost})
    except ProviderError:
        await set_status(search_id, "failed", "The matching service did not answer. Please try again.")
    except Exception as e:
        log.error("search failed", extra={"user_id": user_id, "job": f"search:{search_id}", "err": type(e).__name__})
        try:
            await set_status(search_id, "failed", "Something went wrong. Please try again.")
        except Exception:
            pass


async def reset_stuck() -> int:
    """At start-up: searches left 'running' by a restart become 'failed' (index jobs: step 6)."""
    rows = await db.fetchall(
        "update searches set status = 'failed', error = 'Interrupted, please retry' "
        "where status = 'running' and created_at < now() - interval '10 minutes' returning id")
    return len(rows)
