"""Winning score job (I/O around app/scoring.py): every hour, and on demand.

Per real product (demo products are skipped) one row for all of Algeria, plus one per wilaya
that has delivery data. Rows written by the seed (`is_illustrative = true`) are never touched.
After writing, the alerts job compares the new scores with the previous ones.
"""
import asyncio
import json
import logging
from collections import defaultdict

from .. import db
from ..config import app_setting
from ..scoring import Inputs, compute, demand_parts, meta_signal, median_or_none, tiktok_signal
from . import alerts_job

log = logging.getLogger("worker")
_locks: dict[int, asyncio.Lock] = {}


def _lock() -> asyncio.Lock:
    """One refresh at a time (per event loop: tests run several loops)."""
    loop = id(asyncio.get_running_loop())
    return _locks.setdefault(loop, asyncio.Lock())

DEMAND_DAYS, COMPETITION_DAYS, DELIVERY_DAYS = 60, 30, 90

ITEMS_SQL = """
select i.product_id::text as product_id, i.source, i.author, i.plays,
       t.shares, t.saves, m.days_running, m.is_active,
       coalesce(i.created, i.indexed_at) >= now() - make_interval(days => %s) as recent_demand,
       coalesce(i.created, i.indexed_at) >= now() - make_interval(days => %s) as recent_comp
from items i
left join tiktok_details t on t.item_id = i.id
left join meta_ad_details m on m.item_id = i.id
where i.product_id = any(%s::uuid[])
"""


async def _settings() -> tuple[dict, int, float | None]:
    weights = await app_setting("score_weights", None) or {}
    min_sellers = int(await app_setting("min_sellers_for_stats", 3) or 3)
    rate = await app_setting("usd_to_dzd", None)
    return weights, min_sellers, (float(rate) if rate else None)


async def gather(product_ids: list[str]) -> dict[str, dict]:
    """Signals per product: demand signal, pages, TikTok/Meta stats."""
    out: dict[str, dict] = {p: {"signal": 0.0, "demand_items": 0, "pages": set(), "max_plays": 0,
                                "active_ads": 0, "longest_days": 0} for p in product_ids}
    for r in await db.fetchall(ITEMS_SQL, DEMAND_DAYS, COMPETITION_DAYS, product_ids):
        s = out[r["product_id"]]
        live_ad = r["source"] == "meta" and bool(r["is_active"])
        # An ad still running counts as current, whenever it started.
        if r["recent_demand"] or live_ad:
            s["demand_items"] += 1
            if r["source"] == "tiktok":
                s["signal"] += tiktok_signal(r["plays"], r["shares"], r["saves"])
                s["max_plays"] = max(s["max_plays"], r["plays"] or 0)
            else:
                s["signal"] += meta_signal(r["days_running"], r["is_active"])
                s["longest_days"] = max(s["longest_days"], r["days_running"] or 0)
                s["active_ads"] += 1 if r["is_active"] else 0
        if (r["recent_comp"] or live_ad) and r["author"]:
            s["pages"].add(r["author"].strip().lower())
    return out


async def compute_rows(only: str | None = None) -> list[dict]:
    """Score rows to write (for one product, or all). Demand is always ranked against all products."""
    weights, min_sellers, usd_to_dzd = await _settings()
    products = await db.fetchall(
        "select id::text as id, name, category_id from products where not is_demo and status = 'active'")
    if not products:
        return []
    ids = [p["id"] for p in products]
    signals = await gather(ids)
    with_items = {p: s["signal"] for p, s in signals.items() if s["demand_items"] > 0}
    demand = demand_parts(with_items, {p["id"]: p["category_id"] for p in products})

    delivery = defaultdict(dict)  # product → {wilaya_id or None: stats}
    for r in await db.fetchall("select * from delivery_stats(%s, %s, false)", min_sellers, DELIVERY_DAYS):
        delivery[str(r["product_id"])][r["wilaya_id"]] = r
    wilayas = {r["id"]: r for r in await db.fetchall("select id, name_fr, example_delivery_fee_da from wilayas")}
    logs = defaultdict(list)
    for r in await db.fetchall(
            "select product_id::text as p, sell_price_da, delivery_fee_da from outcome_logs "
            "where not is_demo and period_end >= current_date - %s", DELIVERY_DAYS):
        logs[r["p"]].append(r)
    local = {r["p"]: r["price"] for r in await db.fetchall(
        "select product_id::text as p, min(price_da) as price from local_supplier_prices group by 1")}
    china = {}
    if usd_to_dzd:
        china = {r["p"]: float(r["price"]) * usd_to_dzd for r in await db.fetchall(
            "select p, min(price_usd) as price from ("
            "  select s.product_id::text as p, o.price_usd from searches s"
            "  join supplier_offers o on o.image_hash = s.image_hash where s.product_id is not null"
            "  union all"
            "  select ps.product_id::text, o.price_usd from product_suppliers ps"
            "  join supplier_offers o on o.id = ps.supplier_offer_id) x "
            "where price_usd is not null group by p")}

    rows = []
    for p in products:
        pid = p["id"]
        if only and pid != only:
            continue
        sig = signals[pid]
        sell = median_or_none(r["sell_price_da"] for r in logs[pid])
        unit = local.get(pid, china.get(pid))
        log_fee = median_or_none(r["delivery_fee_da"] for r in logs[pid])
        for wilaya_id in [None] + [w for w in delivery[pid] if w is not None]:
            st = delivery[pid].get(wilaya_id) or {}
            w = wilayas.get(wilaya_id) if wilaya_id else None
            fee = (w or {}).get("example_delivery_fee_da") or log_fee
            score = compute(Inputs(
                name=p["name"], wilaya_name=w["name_fr"] if w else None,
                delivered_rate=float(st["delivered_rate"]) if st.get("delivered_rate") is not None else None,
                orders=int(st.get("orders") or 0), sellers=int(st.get("sellers") or 0),
                demand=demand.get(pid), max_plays=sig["max_plays"], active_ads=sig["active_ads"],
                longest_days=sig["longest_days"], sell_da=sell, unit_cost_da=unit, delivery_fee_da=fee,
                active_pages=len(sig["pages"]) if sig["demand_items"] or sig["pages"] else None,
            ), weights)
            if score:
                rows.append({"product_id": pid, "wilaya_id": wilaya_id, "name": p["name"], **score.__dict__})
    return rows


UPSERT = """
insert into product_scores (product_id, wilaya_id, winning_score, demand_score, delivered_rate, margin_score,
  competition_score, active_pages, sample_orders, sample_sellers, is_illustrative, explanation, computed_at)
values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, false, %s, now())
on conflict (product_id, (coalesce(wilaya_id, 0))) do update set
  winning_score = excluded.winning_score, demand_score = excluded.demand_score,
  delivered_rate = excluded.delivered_rate, margin_score = excluded.margin_score,
  competition_score = excluded.competition_score, active_pages = excluded.active_pages,
  sample_orders = excluded.sample_orders, sample_sellers = excluded.sample_sellers,
  explanation = excluded.explanation, computed_at = now()
where not product_scores.is_illustrative
"""


async def refresh(product_id: str | None = None) -> int:
    """Compute and write scores, then run the alerts. → number of product_scores rows written."""
    async with _lock():
        rows = await compute_rows(product_id)
        scope = [product_id] if product_id else None
        before = {(str(r["product_id"]), r["wilaya_id"]): r for r in await db.fetchall(
            "select product_id, wilaya_id, winning_score, active_pages from product_scores "
            "where not is_illustrative" + (" and product_id = %s" if scope else ""), *(scope or []))}
        written = 0
        async with db.transaction() as conn:
            async with conn.cursor() as cur:
                for r in rows:
                    await cur.execute(UPSERT, (
                        r["product_id"], r["wilaya_id"], r["winning_score"], r["demand_score"], r["delivered_rate"],
                        r["margin_score"], r["competition_score"], r["active_pages"], r["sample_orders"],
                        r["sample_sellers"], json.dumps(r["explanation"], ensure_ascii=False)))
                    written += cur.rowcount
            # Rows that no longer have a score (e.g. data removed) are dropped.
            keep = {(r["product_id"], r["wilaya_id"]) for r in rows}
            stale = [k for k in before if k not in keep and (not product_id or k[0] == product_id)]
            for pid, wid in stale:
                await conn.execute("delete from product_scores where product_id = %s and coalesce(wilaya_id, 0) = %s "
                                   "and not is_illustrative", (pid, wid or 0))
        try:
            n_alerts = await alerts_job.run(rows, before)
        except Exception as e:  # alerts must never undo the scores
            log.error("alerts failed", extra={"err": type(e).__name__})
            n_alerts = 0
        log.info("scores refreshed", extra={"job": f"scores:{written} rows, {n_alerts} alerts"})
        return written
