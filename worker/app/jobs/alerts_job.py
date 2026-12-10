"""Alerts after each scores run (WORKER_PROMPT §6), for watchlist rows with notify = true:
  score_up / score_down  winning score moved by ≥ 10 since the last alert of that kind
                         (or since the previous run when there was no alert yet)
  saturation             active pages grew by ≥ 50 % and are ≥ 10
At most one alert per user, product, kind and day."""
import json

from .. import db

MOVE, SAT_GROWTH, SAT_MIN = 10, 1.5, 10


async def run(rows: list[dict], before: dict[tuple, dict]) -> int:
    if not rows:
        return 0
    new = {(r["product_id"], r["wilaya_id"]): r for r in rows}
    products = list({r["product_id"] for r in rows})
    watch = await db.fetchall(
        "select w.user_id::text as user_id, w.product_id::text as product_id, w.wilaya_id, p.name, "
        "       wi.name_fr as wilaya_name "
        "from watchlist w join products p on p.id = w.product_id "
        "left join wilayas wi on wi.id = w.wilaya_id "
        "where w.notify and w.product_id = any(%s::uuid[])", products)
    if not watch:
        return 0
    last = {}  # (user, product, kind) → data of the latest alert
    for a in await db.fetchall(
            "select distinct on (user_id, product_id, kind) user_id::text as u, product_id::text as p, kind, data, created_at, "
            "       created_at >= date_trunc('day', now()) as today "
            "from alerts where product_id = any(%s::uuid[]) and kind in ('score_up','score_down','saturation') "
            "order by user_id, product_id, kind, created_at desc", products):
        last[(a["u"], a["p"], a["kind"])] = a

    out = []
    for w in watch:
        key = (w["product_id"], w["wilaya_id"]) if (w["product_id"], w["wilaya_id"]) in new else (w["product_id"], None)
        cur = new.get(key)
        if not cur:
            continue
        prev = before.get(key) or {}
        where = w["wilaya_name"] if key[1] else "Algeria"
        u, p = w["user_id"], w["product_id"]

        # score moves: baseline = score in the latest score alert, else the previous run
        last_score = max((last.get((u, p, k)) for k in ("score_up", "score_down") if last.get((u, p, k))),
                         key=lambda a: a.get("created_at") or 0, default=None)
        base = (last_score or {}).get("data", {}) or {}
        base = base.get("score", prev.get("winning_score"))
        if base is not None and abs(cur["winning_score"] - base) >= MOVE:
            kind = "score_up" if cur["winning_score"] > base else "score_down"
            if not (last.get((u, p, kind)) or {}).get("today"):
                word = "up" if kind == "score_up" else "down"
                out.append((u, p, key[1], kind, f"{w['name']}: score {word} in {where}",
                            f"Winning score went from {base} to {cur['winning_score']}.",
                            {"score": cur["winning_score"], "previous": base}))

        # saturation: many more pages selling it
        sat = last.get((u, p, "saturation"))
        pages_base = ((sat or {}).get("data") or {}).get("active_pages", prev.get("active_pages"))
        pages = cur.get("active_pages")
        if pages_base and pages is not None and pages >= SAT_MIN and pages >= pages_base * SAT_GROWTH:
            if not (sat or {}).get("today"):
                out.append((u, p, key[1], "saturation", f"{w['name']}: more sellers now",
                            f"{pages} pages are selling it (was {pages_base}). It may be getting crowded.",
                            {"active_pages": pages, "previous": pages_base}))

    async with db.transaction() as conn:
        async with conn.cursor() as c:
            await c.executemany(
                "insert into alerts (user_id, product_id, wilaya_id, kind, title, body, data) "
                "values (%s, %s, %s, %s, %s, %s, %s)",
                [(*a[:6], json.dumps(a[6])) for a in out])
    return len(out)
