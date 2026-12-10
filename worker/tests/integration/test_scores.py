"""Save as product → linked items → winning score → alerts, on the real schema."""
import json

import psycopg

from app.jobs import scores_job
from tests.integration.conftest import DSN, H, poll


async def _search_and_save(env, name="Test lamp", category=5):
    c, ids = env["client"], env["ids"]
    await c.post("/search", json={"search_id": ids["a1"]}, headers=H())
    await poll(ids["a1"])
    r = await c.post("/products/from-search", json={"search_id": ids["a1"], "name": f"  {name} ", "category_id": category},
                     headers=H())
    return r


def q(sql, *args):
    with psycopg.connect(DSN) as conn:
        return conn.execute(sql, args).fetchall()


async def test_save_as_product_links_items_and_scores(env):
    r = await _search_and_save(env)
    assert r.status_code == 200
    pid = r.json()["product_id"]
    try:
        assert q("select name, category_id, created_by::text from products where id = %s", pid) == \
            [("Test lamp", 5, env["alice"])]
        assert q("select product_id::text from searches where id = %s", env["ids"]["a1"]) == [(pid,)]
        assert env["uploads"] == [("product-images", f"{pid}.jpg")]
        assert q("select cover_path from products where id = %s", pid) == [(f"{pid}.jpg",)]
        linked = q("select count(*) from items where product_id = %s", pid)[0][0]
        expected = q("select count(*) from search_results where search_id = %s and score >= 0.6", env["ids"]["a1"])[0][0]
        assert linked == expected > 0
        await scores_job.refresh(pid)
        rows = q("select wilaya_id, winning_score, demand_score, competition_score, active_pages, delivered_rate, "
                 "is_illustrative, explanation from product_scores where product_id = %s", pid)
        assert len(rows) == 1
        wid, win, demand, comp, pages, delivered, illus, expl = rows[0]
        assert wid is None and illus is False and delivered is None and 0 <= win <= 100
        assert expl["missing"][0] == "delivered" and expl["why"] and expl["next_step"]
        assert (demand is None) == (comp is None) or comp is not None
    finally:
        q_del(pid)


def q_del(pid):
    with psycopg.connect(DSN, autocommit=True) as conn:
        conn.execute("update items set product_id = null where product_id = %s", (pid,))
        conn.execute("delete from products where id = %s", (pid,))


async def test_from_search_rules(env):
    c, ids = env["client"], env["ids"]
    r = await c.post("/products/from-search", json={"search_id": ids["a1"], "name": "Lamp", "category_id": 5}, headers=H())
    assert r.status_code == 400 and "finish" in r.json()["message"]  # search not run yet
    r = await c.post("/products/from-search", json={"search_id": ids["b1"], "name": "Lamp", "category_id": 5}, headers=H())
    assert r.status_code == 404
    r = await c.post("/products/from-search", json={"search_id": ids["a1"], "name": "L", "category_id": 5}, headers=H())
    assert r.status_code == 400 and r.json()["error"] == "invalid_body"
    r = await _search_and_save(env, category=999)
    assert r.status_code == 400 and r.json()["message"] == "Unknown category."


async def test_refresh_is_admin_only(env):
    r = await env["client"].post("/scores/refresh", json={}, headers=H())
    assert r.status_code == 404


async def test_alert_when_score_moves_10(env):
    pid = (await _search_and_save(env)).json()["product_id"]
    try:
        with psycopg.connect(DSN, autocommit=True) as conn:
            conn.execute("insert into watchlist (user_id, product_id) values (%s, %s)", (env["alice"], pid))
        await scores_job.refresh(pid)
        score = q("select winning_score from product_scores where product_id = %s", pid)[0][0]
        # pretend the previous run was 15 points lower
        with psycopg.connect(DSN, autocommit=True) as conn:
            conn.execute("update product_scores set winning_score = %s where product_id = %s", (max(score - 15, 0), pid))
        await scores_job.refresh(pid)
        alerts = q("select kind, title, data from alerts where product_id = %s", pid)
        assert len(alerts) == 1 and alerts[0][0] == "score_up" and "score up" in alerts[0][1]
        assert alerts[0][2]["score"] == score
        # same move again today → no second alert of that kind
        with psycopg.connect(DSN, autocommit=True) as conn:
            conn.execute("update product_scores set winning_score = %s where product_id = %s", (max(score - 15, 0), pid))
        await scores_job.refresh(pid)
        assert len(q("select 1 from alerts where product_id = %s", pid)) == 1
    finally:
        q_del(pid)


async def test_illustrative_rows_are_never_overwritten(env):
    pid = (await _search_and_save(env)).json()["product_id"]
    try:
        with psycopg.connect(DSN, autocommit=True) as conn:
            conn.execute("insert into product_scores (product_id, winning_score, is_illustrative, explanation) "
                         "values (%s, 42, true, %s)", (pid, json.dumps({"why": []})))
        await scores_job.refresh(pid)
        assert q("select winning_score, is_illustrative from product_scores where product_id = %s", pid) == [(42, True)]
    finally:
        q_del(pid)
