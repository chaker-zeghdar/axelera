from app.errors import MESSAGES
from tests.conftest import BOB, headers


def is_error(r, status, code):
    assert r.status_code == status, r.text
    assert r.json() == {"error": code, "message": r.json()["message"]}
    assert r.json()["error"] == code


async def test_health_needs_no_auth(client):
    r = await client.get("/health")
    assert r.status_code == 200 and r.json() == {"ok": True, "db": True}


async def test_missing_secret(client):
    is_error(await client.post("/probe/search", json={"search_id": 1}, headers=headers(secret=None)), 401, "unauthenticated")


async def test_wrong_secret(client):
    is_error(await client.post("/probe/search", json={"search_id": 1}, headers=headers(secret="nope")), 401, "unauthenticated")


async def test_bad_jwt(client):
    r = await client.post("/probe/search", json={"search_id": 1}, headers=headers(token="forged"))
    is_error(r, 401, "unauthenticated")
    assert r.json()["message"] == "Your session has expired. Please sign in again."


async def test_missing_jwt(client):
    is_error(await client.post("/probe/search", json={"search_id": 1}, headers=headers(token=None)), 401, "unauthenticated")


async def test_own_search_ok(client):
    r = await client.post("/probe/search", json={"search_id": 1}, headers=headers())
    assert r.status_code == 200


async def test_someone_elses_search_is_404(client):
    # search 2 belongs to Bob; Alice must not learn that it exists
    r = await client.post("/probe/search", json={"search_id": 2}, headers=headers("tok-alice"))
    is_error(r, 404, "not_found")
    missing = await client.post("/probe/search", json={"search_id": 999}, headers=headers("tok-alice"))
    assert missing.json() == r.json()


async def test_non_admin_on_admin_route_is_404(client):
    is_error(await client.post("/probe/admin", headers=headers("tok-alice")), 404, "not_found")


async def test_admin_on_admin_route(client):
    r = await client.post("/probe/admin", headers=headers("tok-admin"))
    assert r.status_code == 200


async def test_unknown_route_uses_error_format(client):
    is_error(await client.post("/nope", headers=headers()), 404, "not_found")


async def test_rate_limit(client):
    # RATE_LIMIT_PER_MINUTE=5 in tests
    codes = [(await client.post("/probe/search", json={"search_id": 1}, headers=headers())).status_code for _ in range(6)]
    assert codes[:5] == [200] * 5
    assert codes[5] == 429
    # per user: Bob is not affected
    r = await client.post("/probe/search", json={"search_id": 2}, headers=headers("tok-bob"))
    assert r.status_code == 200


def test_messages_match_dashboard():
    # web/lib/worker/contract.ts WORKER_ERROR_MESSAGES
    assert MESSAGES[401][1] == "Your session has expired. Please sign in again."
    assert MESSAGES[402][1] == "Monthly limit reached."
    assert MESSAGES[404][1] == "Not found, or not yours."


async def test_health_db_down(client, monkeypatch):
    from app import db

    async def down():
        return False

    monkeypatch.setattr(db, "ping", down)
    r = await client.get("/health")
    assert r.status_code == 503 and r.json() == {"ok": False, "db": False}
