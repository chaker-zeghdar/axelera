from app.ratelimit import TokenBucket
from tests.conftest import ALICE, Fake, headers


async def test_unknown_search_is_404_before_budget(client):
    Fake.spent[ALICE] = 1.99
    r = await client.post("/probe/search", json={"search_id": 3}, headers=headers())
    # search 3 does not exist → 404 before any budget check
    assert r.status_code == 404


async def test_over_budget_is_402(client, monkeypatch):
    from tests import conftest
    monkeypatch.setitem(conftest.SEARCHES, 3, ALICE)
    Fake.spent[ALICE] = 2.0  # budget is 2.0
    r = await client.post("/probe/search", json={"search_id": 3}, headers=headers())
    assert r.status_code == 402
    assert r.json() == {"error": "budget_reached", "message": "Monthly limit reached."}
    assert Fake.paid_calls == 0


async def test_cached_result_allowed_over_budget(client):
    Fake.spent[ALICE] = 100.0
    r = await client.post("/probe/search", json={"search_id": 1}, headers=headers())
    assert r.status_code == 200 and r.json() == {"from": "cache"}


async def test_just_under_budget_allowed(client, monkeypatch):
    from tests import conftest
    monkeypatch.setitem(conftest.SEARCHES, 3, ALICE)
    Fake.spent[ALICE] = 1.999
    r = await client.post("/probe/search", json={"search_id": 3}, headers=headers())
    assert r.status_code == 200 and Fake.paid_calls == 1


def test_token_bucket_refills():
    b = TokenBucket(per_minute=2)
    assert b.allow("u", now=0) and b.allow("u", now=0)
    assert not b.allow("u", now=0)
    assert b.allow("u", now=30)  # 2/min → one token back after 30 s
