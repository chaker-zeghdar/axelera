import psycopg

from app.models import StoreResult, SupplierOffer, SupplierOfferDetails
from tests.integration.conftest import DSN, H, Calls, poll, set_budget, usage


async def test_search_end_to_end(env):
    c, ids = env["client"], env["ids"]
    r = await c.post("/search", json={"search_id": ids["a1"]}, headers=H())
    assert r.status_code == 200 and r.json() == {"status": "running"}
    done = await poll(ids["a1"])
    assert done == {"status": "done", "error": None, "results": 30}
    with psycopg.connect(DSN) as conn:
        top = conn.execute("select rank, score, best_frame_id from search_results where search_id = %s "
                           "order by rank limit 1", (ids["a1"],)).fetchone()
        assert top[0] == 1 and top[1] > 0.999 and top[2] is not None  # the query was that frame's own vector
        assert conn.execute("select embedding is not null from searches where id = %s", (ids["a1"],)).fetchone()[0]
    assert usage(env["alice"]) == [("jina", "embed")]


async def test_same_photo_again_is_free(env):
    c, ids = env["client"], env["ids"]
    await c.post("/search", json={"search_id": ids["a1"]}, headers=H())
    await poll(ids["a1"])
    set_budget(env["alice"], 0)  # over budget now: the cached copy must still work
    r = await c.post("/search", json={"search_id": ids["a2"]}, headers=H())
    assert r.status_code == 200
    assert (await poll(ids["a2"]))["results"] == 30
    assert Calls.jina == 1


async def test_search_over_budget_is_402(env):
    set_budget(env["alice"], 0)
    r = await env["client"].post("/search", json={"search_id": env["ids"]["a1"]}, headers=H())
    assert r.status_code == 402 and r.json()["error"] == "budget_reached"
    assert Calls.jina == 0


async def test_someone_elses_search_is_404(env):
    c, ids = env["client"], env["ids"]
    for path, body in (("/search", {}), ("/stores", {"country": "dz"}), ("/suppliers", {"sites": ["1688"]})):
        r = await c.post(path, json={"search_id": ids["b1"], **body}, headers=H("tok-alice"))
        assert r.status_code == 404 and r.json()["error"] == "not_found", path


async def test_stores_paid_once(env):
    c, ids = env["client"], env["ids"]
    r = await c.post("/stores", json={"search_id": ids["a1"], "country": "DZ"}, headers=H())
    assert r.status_code == 200
    rows = [StoreResult(**x) for x in r.json()]
    assert [s.shop for s in rows] == ["A", "B"] and rows[0].country == "dz" and rows[0].rank == 1
    again = await c.post("/stores", json={"search_id": ids["a2"], "country": "dz"}, headers=H())
    assert again.json() == r.json() and Calls.serpapi == 1
    assert usage(env["alice"]) == [("serpapi", "lens")]


async def test_stores_bad_country_is_400(env):
    r = await env["client"].post("/stores", json={"search_id": env["ids"]["a1"], "country": "dza"}, headers=H())
    assert r.status_code == 400 and r.json()["error"] == "invalid_body"


async def test_suppliers_only_missing_sites_are_fetched(env):
    c, ids = env["client"], env["ids"]
    r = await c.post("/suppliers", json={"search_id": ids["a1"], "sites": ["alibaba"]}, headers=H())
    assert r.status_code == 200 and {o["site"] for o in r.json()} == {"alibaba"}
    r = await c.post("/suppliers", json={"search_id": ids["a1"], "sites": ["aliexpress", "1688", "alibaba"]},
                     headers=H())
    offers = [SupplierOffer(**x) for x in r.json()]
    assert [(o.site, o.rank) for o in offers] == [("1688", 1), ("1688", 2), ("alibaba", 1), ("alibaba", 2),
                                                 ("aliexpress", 1), ("aliexpress", 2)]
    assert Calls.apify_sites == ["alibaba", "1688", "aliexpress"]
    assert offers[0].specs == [["Material", "Steel"]] and offers[0].extra == {"tradeAssurance": True}
    assert [a for _, a in usage(env["alice"])] == ["suppliers_alibaba", "suppliers_1688", "suppliers_aliexpress"]


async def test_suppliers_partial_failure_returns_the_rest(env, monkeypatch):
    monkeypatch.setenv("FAIL_ALIEXPRESS", "1")
    r = await env["client"].post("/suppliers", json={"search_id": env["ids"]["a1"], "sites": ["1688", "aliexpress"]},
                                 headers=H())
    assert r.status_code == 200 and {o["site"] for o in r.json()} == {"1688"}
    assert [a for _, a in usage(env["alice"])] == ["suppliers_1688"]  # the failed site is not billed


async def test_supplier_details_price_tiers_and_cache(env):
    c, ids = env["client"], env["ids"]
    offers = (await c.post("/suppliers", json={"search_id": ids["a1"], "sites": ["1688"]}, headers=H())).json()
    url = offers[0]["product_url"]
    r = await c.post("/supplier-details", json={"product_url": url}, headers=H())
    assert r.status_code == 200
    d = SupplierOfferDetails(**r.json())
    assert [t.model_dump() for t in d.price_tiers] == [
        {"min_qty": 2, "max_qty": 49, "price_usd": 3.5}, {"min_qty": 50, "max_qty": None, "price_usd": 3.1}]
    r2 = await c.post("/supplier-details", json={"product_url": url}, headers=H("tok-bob"))
    assert r2.status_code == 200 and Calls.details == 1  # cached for everyone


async def test_supplier_details_unknown_url_is_404(env):
    r = await env["client"].post("/supplier-details", json={"product_url": "https://evil.test/x"}, headers=H())
    assert r.status_code == 404 and Calls.details == 0
