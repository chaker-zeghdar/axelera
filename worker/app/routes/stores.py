"""POST /stores {search_id, country} → store_results rows (Google Lens via SerpApi, cached)."""
from fastapi import APIRouter, Depends

from .. import budget, db, storage
from ..auth import User, current_user, own_search
from ..errors import ApiError
from ..jobs import queue
from ..jobs.search_job import UPLOAD_BUCKET
from ..models import StoreResult, StoresBody
from ..providers import serpapi
from ..providers.base import ProviderError

router = APIRouter()
COLS = ("title", "url", "shop", "shop_icon", "image_url", "price_text", "price_value", "currency", "in_stock")


async def cached(image_hash: str, country: str) -> list[dict]:
    return await db.fetchall(
        "select * from store_results where image_hash = %s and country = %s order by rank", image_hash, country)


async def fetch_and_cache(search: dict, country: str, user_id: str) -> list[dict]:
    rows = await cached(search["image_hash"], country)  # someone may have just filled it
    if rows:
        return rows
    try:
        url = await storage.signed_url(UPLOAD_BUCKET, search["image_path"], 600)
    except Exception as e:
        raise ApiError(404, message="The photo is missing. Please upload it again.") from e
    found = await serpapi.lens(url, country)
    await budget.log_usage(user_id, "serpapi", "lens", serpapi.COST_PER_SEARCH, units=1,
                           ref=f"search:{search['id']}")
    if found:
        async with db.transaction() as conn:
            async with conn.cursor() as c:
                await c.executemany(
                    f"insert into store_results (image_hash, country, rank, {', '.join(COLS)}) "
                    f"values (%s, %s, %s, {', '.join(['%s'] * len(COLS))})",
                    [(search["image_hash"], country, rank, *(r[k] for k in COLS)) for rank, r in enumerate(found, 1)])
    return await cached(search["image_hash"], country)


@router.post("/stores", response_model=list[StoreResult])
async def stores(body: StoresBody, user: User = Depends(current_user)):
    await own_search(body.search_id, user)
    search = await db.fetchone("select id, image_hash, image_path from searches where id = %s", body.search_id)
    rows = await cached(search["image_hash"], body.country)
    if rows:
        return rows  # cached: free, never blocked by the budget
    await budget.require_budget(user)
    try:
        return await queue.single_flight(
            f"stores:{search['image_hash']}:{body.country}",
            lambda: fetch_and_cache(search, body.country, user.id))
    except ProviderError as e:
        raise ApiError(502, message=e.message) from e
