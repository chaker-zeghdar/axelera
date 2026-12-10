"""Integration tests: the real routes and SQL against Postgres + pgvector with the real
migrations (see README "Local test database"). Supabase Auth/Storage and every paid provider
are replaced with fakes, so nothing is spent. Skipped when TEST_DATABASE_URL is unreachable."""
import os
import uuid

import httpx
import psycopg
import pytest

DSN = os.environ.get("TEST_DATABASE_URL", "postgresql://postgres:pw@localhost:55432/postgres")

from app import auth, budget, config, db, ratelimit, storage  # noqa: E402
from app.jobs import queue  # noqa: E402
from app.main import create_app  # noqa: E402
from app.providers import apify, jina, serpapi  # noqa: E402

try:
    with psycopg.connect(DSN, connect_timeout=3) as _c:
        HAVE_DB = _c.execute("select count(*) from frames").fetchone()[0] > 0
except Exception:
    HAVE_DB = False

pytestmark = pytest.mark.skipif(not HAVE_DB, reason="no test database with frames")


class Calls:
    jina = serpapi = 0
    apify_sites: list[str] = []
    details = 0


def _frame_vector(conn, item_like: str) -> list[float]:
    row = conn.execute("select embedding::text from frames where item_id like %s order by id limit 1",
                       (item_like,)).fetchone()
    return [float(x) for x in row[0].strip("[]").split(",")]


@pytest.fixture
async def env(monkeypatch):
    """Two users with their own searches; fakes for auth, storage and providers."""
    monkeypatch.setenv("SUPABASE_DB_URL", DSN)
    monkeypatch.setenv("WORKER_SHARED_SECRET", "test-secret")
    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "1000")
    # Never reach real services, even if a fake is missing: dead address, fake keys.
    for k, v in {"SUPABASE_URL": "http://127.0.0.1:9", "SUPABASE_SERVICE_ROLE_KEY": "test",
                 "JINA_API_KEY": "test", "APIFY_TOKEN": "test", "SERPAPI_KEY": "test"}.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setattr(storage, "_client", None)
    monkeypatch.setattr(auth, "_supabase", None)
    config.get_settings.cache_clear()
    ratelimit.reset()
    Calls.jina = Calls.serpapi = Calls.details = 0
    Calls.apify_sites = []
    alice, bob = str(uuid.uuid4()), str(uuid.uuid4())
    h1, h2 = uuid.uuid4().hex, uuid.uuid4().hex
    with psycopg.connect(DSN, autocommit=True) as c:
        for uid in (alice, bob):
            c.execute("insert into auth.users (id, email) values (%s, %s)", (uid, f"{uid}@test"))
        vec = _frame_vector(c, "meta_%")
        ids = {}
        for name, uid, h in (("a1", alice, h1), ("a2", alice, h1), ("b1", bob, h2)):
            ids[name] = c.execute(
                "insert into searches (user_id, image_hash, image_path, source_filter) "
                "values (%s, %s, %s, 'all') returning id", (uid, h, f"{uid}/{h}.jpg")).fetchone()[0]

    tokens = {"tok-alice": alice, "tok-bob": bob}

    async def verify_jwt(t):
        return tokens.get(t)

    async def download(bucket, path):
        return b"\xff\xd8fake-jpeg"

    uploads = []

    async def upload(bucket, path, data, content_type="image/jpeg"):
        uploads.append((bucket, path))
        return path

    async def signed_url(bucket, path, expires_in=600):
        return f"https://storage.test/{bucket}/{path}?token=x"

    async def embed_image(image):
        Calls.jina += 1
        return vec, 274, 0.0000137

    async def lens(url, country):
        Calls.serpapi += 1
        return [{"title": "Shop A item", "url": "https://a.test/p", "shop": "A", "shop_icon": None,
                 "image_url": None, "price_text": "$20", "price_value": 20.0, "currency": "$", "in_stock": True},
                {"title": "No price", "url": "https://b.test/p", "shop": "B", "shop_icon": None,
                 "image_url": None, "price_text": None, "price_value": None, "currency": None, "in_stock": None}]

    async def search_suppliers(jpg, sites):
        Calls.apify_sites += sites
        out = {}
        for s in sites:
            if s == "aliexpress" and os.environ.get("FAIL_ALIEXPRESS"):
                out[s] = apify.ProviderError("apify")
                continue
            out[s] = [apify.offer_row(s, r, {"url": f"https://{s}.test/{h1}/{r}", "title": f"{s} {r}",
                                             "price": 1.5 + r, "moq": 2, "specs": [("Material", "Steel")],
                                             "tradeAssurance": True}) for r in (1, 2)]
        return out

    async def product_details(site, url):
        Calls.details += 1
        return apify.details_row(site, url, {"title": "Full", "tiers": [{"min": 2, "price": 3.5}, {"min": 50, "price": 3.1}],
                                             "specs": [("Material", "Steel")], "services": ["Trade Assurance"]})

    monkeypatch.setattr(auth, "verify_jwt", verify_jwt)
    monkeypatch.setattr(storage, "download", download)
    monkeypatch.setattr(storage, "signed_url", signed_url)
    monkeypatch.setattr(storage, "upload", upload)
    monkeypatch.setattr(jina, "embed_image", embed_image)
    monkeypatch.setattr(serpapi, "lens", lens)
    monkeypatch.setattr(apify, "search_suppliers", search_suppliers)
    monkeypatch.setattr(apify, "product_details", product_details)

    await db.open_pool()
    app = create_app(with_lifespan=False)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://w") as client:
        yield {"client": client, "alice": alice, "bob": bob, "ids": ids, "hash": h1, "uploads": uploads}
    await queue.drain()
    await db.close_pool()
    with psycopg.connect(DSN, autocommit=True) as c:
        c.execute("delete from store_results where image_hash in (%s, %s)", (h1, h2))
        c.execute("delete from supplier_offers where image_hash in (%s, %s)", (h1, h2))
        c.execute("delete from supplier_offer_details where product_url like %s", (f"%{h1}%",))
        c.execute("delete from api_usage where user_id in (%s, %s)", (alice, bob))
        c.execute("delete from auth.users where id in (%s, %s)", (alice, bob))  # cascades


def H(token="tok-alice"):
    return {"X-Worker-Secret": "test-secret", "Authorization": f"Bearer {token}"}


async def poll(search_id: int) -> dict:
    await queue.drain()
    with psycopg.connect(DSN) as c:
        row = c.execute("select status, error from searches where id = %s", (search_id,)).fetchone()
        n = c.execute("select count(*) from search_results where search_id = %s", (search_id,)).fetchone()[0]
    return {"status": row[0], "error": row[1], "results": n}


def usage(user_id: str) -> list[tuple]:
    with psycopg.connect(DSN) as c:
        return c.execute("select provider, action from api_usage where user_id = %s order by id", (user_id,)).fetchall()


def set_budget(user_id: str, usd: float) -> None:
    with psycopg.connect(DSN, autocommit=True) as c:
        c.execute("update profiles set monthly_budget_usd = %s where id = %s", (usd, user_id))
