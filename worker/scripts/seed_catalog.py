"""Create the catalog's first real products from photos, exactly like "Save as product":
photo search → product → matched items linked → winning scores. Idempotent by product name.

    uv run python -m scripts.seed_catalog catalog.json

catalog.json: [{"photo": "path.jpg", "name": "...", "category": "beauty"}, ...]  (category = slug)
Products are created by a dedicated "catalog" account (no password anyone knows).
"""
import asyncio
import hashlib
import json
import secrets
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import db, storage  # noqa: E402
from app.config import app_setting, get_settings  # noqa: E402
from app.jobs import scores_job, search_job  # noqa: E402
from app.routes.products import create_from_search  # noqa: E402

CATALOG_EMAIL = "catalog@axelera.online"


async def catalog_user() -> str:
    row = await db.fetchone("select id::text from auth.users where email = %s", CATALOG_EMAIL)
    if row:
        return row["id"]
    s = get_settings()
    key = s.supabase_service_role_key.get_secret_value()
    r = httpx.post(f"{s.supabase_url}/auth/v1/admin/users", headers={"apikey": key, "Authorization": f"Bearer {key}"},
                   json={"email": CATALOG_EMAIL, "password": secrets.token_urlsafe(32), "email_confirm": True,
                         "user_metadata": {"full_name": "AXELERA catalog"}}, timeout=30)
    r.raise_for_status()
    return r.json()["id"]


async def main(spec: Path) -> None:
    await db.open_pool()
    entries = json.loads(spec.read_text())
    cats = {r["slug"]: r["id"] for r in await db.fetchall("select id, slug from categories")}
    threshold = float(await app_setting("likely_match_threshold", 0.6) or 0.6)
    uid = await catalog_user()
    for e in entries:
        if await db.fetchone("select 1 from products where name = %s and not is_demo", e["name"]):
            print(f"= {e['name']}: already there")
            continue
        photo = (spec.parent / e["photo"]).read_bytes() if not Path(e["photo"]).is_absolute() else Path(e["photo"]).read_bytes()
        h = hashlib.sha256(photo).hexdigest()
        path = f"{uid}/{h}.jpg"
        await storage.upload(search_job.UPLOAD_BUCKET, path, photo)
        sid = (await db.fetchone(
            "insert into searches (user_id, image_hash, image_path, source_filter) values (%s, %s, %s, 'all') "
            "returning id", uid, h, path))["id"]
        await search_job.run(sid, uid)
        search = await db.fetchone("select id, image_path, status, error from searches where id = %s", sid)
        if search["status"] != "done":
            print(f"! {e['name']}: search {search['status']} ({search['error']})")
            continue
        pid = await create_from_search(search, e["name"], cats[e["category"]], uid, threshold)
        n = (await db.fetchone("select count(*) as n from items where product_id = %s", pid))["n"]
        print(f"+ {e['name']}: {n} videos/ads linked")
    written = await scores_job.refresh()
    print(f"scores: {written} rows written")
    for r in await db.fetchall(
            "select p.name, s.winning_score, s.demand_score, s.competition_score, s.active_pages "
            "from product_scores s join products p on p.id = s.product_id "
            "where not s.is_illustrative and s.wilaya_id is null order by s.winning_score desc"):
        print(f"  {r["winning_score"]:>3}  demand {r['demand_score']!s:>4}  competition {r['competition_score']!s:>4}"
              f" ({r['active_pages']} pages)  {r['name']}")
    await db.close_pool()


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
