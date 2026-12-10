"""POST /suppliers {search_id, sites[]} → supplier_offers rows, ordered by site then rank.
POST /supplier-details {product_url} → one supplier_offer_details row.
Both cached: a photo+site, or a product URL, is paid for once."""
import json

from fastapi import APIRouter, Depends

from .. import budget, db, storage
from ..auth import User, current_user, own_search
from ..errors import ApiError
from ..jobs import queue
from ..jobs.search_job import UPLOAD_BUCKET
from ..models import SupplierDetailsBody, SupplierOffer, SupplierOfferDetails, SuppliersBody
from ..providers import apify
from ..providers.base import ProviderError

router = APIRouter()
SITE_ORDER = {s: i for i, s in enumerate(apify.SITES)}
OFFER_COLS = ("site", "rank", "product_url", "title", "price_usd", "price_max_usd", "original_price_usd",
              "discount_pct", "moq", "sold", "rating", "reviews", "supplier_name", "supplier_url",
              "supplier_location", "supplier_years", "badge", "similarity", "images", "specs", "extra")
JSON_COLS = {"specs", "extra", "price_tiers", "variants", "shipping", "sample", "supplier", "reviews"}
DETAIL_COLS = ("product_url", "site", "title", "images", "video_url", "price_tiers", "moq", "unit", "variants",
               "sku_count", "stock", "sold", "specs", "shipping", "sample", "services", "supplier", "reviews")


def _val(col: str, v):
    return json.dumps(v, ensure_ascii=False) if col in JSON_COLS and v is not None else v


async def offers_for(image_hash: str, sites: list[str]) -> list[dict]:
    rows = await db.fetchall(
        "select * from supplier_offers where image_hash = %s and site = any(%s)", image_hash, sites)
    return sorted(rows, key=lambda r: (SITE_ORDER[r["site"]], r["rank"] or 0))


async def fetch_sites(search: dict, sites: list[str], user_id: str) -> dict[str, str]:
    """Run the actors for `sites`, cache what comes back. → {site: error message} for failures."""
    have = {r["site"] for r in await db.fetchall(
        "select distinct site from supplier_offers where image_hash = %s and site = any(%s)",
        search["image_hash"], sites)}
    todo = [s for s in sites if s not in have]
    if not todo:
        return {}
    try:
        image = await storage.download(UPLOAD_BUCKET, search["image_path"])
    except Exception as e:
        raise ApiError(404, message="The photo is missing. Please upload it again.") from e
    results = await apify.search_suppliers(image, todo)
    failed = {}
    for site, res in results.items():
        if isinstance(res, ProviderError):
            failed[site] = res.message
            continue
        await budget.log_usage(user_id, "apify", f"suppliers_{site}", apify.SEARCH_COST[site],
                               units=len(res), ref=f"search:{search['id']}")
        if res:
            async with db.transaction() as conn:
                async with conn.cursor() as c:
                    await c.executemany(
                        f"insert into supplier_offers (image_hash, {', '.join(OFFER_COLS)}) "
                        f"values (%s, {', '.join(['%s'] * len(OFFER_COLS))})",
                        [(search["image_hash"], *(_val(k, r[k]) for k in OFFER_COLS)) for r in res])
    return failed


@router.post("/suppliers", response_model=list[SupplierOffer])
async def suppliers(body: SuppliersBody, user: User = Depends(current_user)):
    await own_search(body.search_id, user)
    sites = sorted(set(body.sites), key=SITE_ORDER.get)
    search = await db.fetchone("select id, image_hash, image_path from searches where id = %s", body.search_id)
    rows = await offers_for(search["image_hash"], sites)
    missing = [s for s in sites if s not in {r["site"] for r in rows}]
    if not missing:
        return rows  # all cached
    await budget.require_budget(user)
    failed = await queue.single_flight(
        f"suppliers:{search['image_hash']}:{','.join(missing)}",
        lambda: fetch_sites(search, missing, user.id))
    rows = await offers_for(search["image_hash"], sites)
    if failed and len(failed) == len(missing) and not rows:
        raise ApiError(502)
    return rows


async def cached_details(url: str) -> dict | None:
    return await db.fetchone("select * from supplier_offer_details where product_url = %s", url)


async def fetch_details(site: str, url: str, user_id: str) -> dict:
    row = await cached_details(url)
    if row:
        return row
    d = await apify.product_details(site, url)
    await budget.log_usage(user_id, "apify", "supplier_details", apify.DETAILS_COST[site], units=1, ref=url[:300])
    await db.execute(
        f"insert into supplier_offer_details ({', '.join(DETAIL_COLS)}) "
        f"values ({', '.join(['%s'] * len(DETAIL_COLS))}) on conflict (product_url) do nothing",
        *(_val(k, d[k]) for k in DETAIL_COLS))
    return await cached_details(url)


@router.post("/supplier-details", response_model=SupplierOfferDetails)
async def supplier_details(body: SupplierDetailsBody, user: User = Depends(current_user)):
    row = await cached_details(body.product_url)
    if row:
        return row
    offer = await db.fetchone("select site from supplier_offers where product_url = %s limit 1", body.product_url)
    if not offer:
        raise ApiError(404)  # only offers we found can be looked up
    await budget.require_budget(user)
    try:
        return await queue.single_flight(
            f"details:{body.product_url}", lambda: fetch_details(offer["site"], body.product_url, user.id))
    except ProviderError as e:
        raise ApiError(502, message=e.message) from e
