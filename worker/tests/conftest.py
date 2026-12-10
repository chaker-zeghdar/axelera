"""Unit-test setup: no database, no Supabase. The I/O functions are replaced with fakes.
Integration tests against Postgres+pgvector come once the migrations are in the repo."""

import httpx
import pytest
from fastapi import APIRouter, Depends

from app import auth, budget, db, ratelimit
from app.auth import User, admin_user, current_user, own_search
from app.budget import require_budget
from app.config import get_settings
from app.main import create_app

SECRET = "test-secret"
ALICE, BOB, ADMIN = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222", "33333333-3333-3333-3333-333333333333"
TOKENS = {"tok-alice": ALICE, "tok-bob": BOB, "tok-admin": ADMIN}
PROFILES = {
    ALICE: {"id": ALICE, "role": "user", "plan": "beta", "monthly_budget_usd": 2.0},
    BOB: {"id": BOB, "role": "user", "plan": "beta", "monthly_budget_usd": 2.0},
    ADMIN: {"id": ADMIN, "role": "admin", "plan": "pro", "monthly_budget_usd": 50.0},
}
SEARCHES = {1: ALICE, 2: BOB}  # search_id -> owner
CACHED = {1}  # searches whose result is already cached


class Fake:
    spent: dict[str, float] = {}
    paid_calls = 0


def headers(token: str | None = "tok-alice", secret: str | None = SECRET) -> dict:
    h = {}
    if secret is not None:
        h["X-Worker-Secret"] = secret
    if token is not None:
        h["Authorization"] = f"Bearer {token}"
    return h


def probe_router() -> APIRouter:
    """Routes that use the real dependencies the way the real routes will."""
    r = APIRouter()

    @r.post("/probe/search")
    async def probe_search(body: dict, user: User = Depends(current_user)):
        sid = int(body.get("search_id", 0))
        await own_search(sid, user)
        if sid in CACHED:
            return {"from": "cache"}  # cached results are free: no budget check
        await require_budget(user)
        Fake.paid_calls += 1
        return {"from": "provider"}

    @r.post("/probe/admin")
    async def probe_admin(user: User = Depends(admin_user)):
        return {"ok": True}

    return r


@pytest.fixture(autouse=True)
def fakes(request, monkeypatch):
    if "integration" in request.node.nodeid:
        yield  # integration tests use the real database and their own fakes
        return
    monkeypatch.setenv("WORKER_SHARED_SECRET", SECRET)
    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "5")
    get_settings.cache_clear()
    ratelimit.reset()
    Fake.spent, Fake.paid_calls = {}, 0

    async def verify_jwt(token):
        return TOKENS.get(token)

    async def load_profile(uid):
        return PROFILES.get(uid)

    async def search_owner(sid):
        return SEARCHES.get(sid)

    async def spent_this_month(uid):
        return Fake.spent.get(uid, 0.0)

    async def ping():
        return True

    monkeypatch.setattr(auth, "verify_jwt", verify_jwt)
    monkeypatch.setattr(auth, "load_profile", load_profile)
    monkeypatch.setattr(auth, "search_owner", search_owner)
    monkeypatch.setattr(budget, "spent_this_month", spent_this_month)
    monkeypatch.setattr(db, "ping", ping)
    yield


@pytest.fixture
async def client():
    app = create_app(with_lifespan=False)
    app.include_router(probe_router())
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://w") as c:
        yield c
