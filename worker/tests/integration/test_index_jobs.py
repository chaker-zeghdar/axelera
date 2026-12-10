"""Index job: collected records → frames → Storage → items/details/media/frames rows."""
import io
import uuid

import psycopg
from PIL import Image

from app.jobs import index_job, queue
from app.providers import collect, frames, jina
from tests.integration.conftest import DSN, H


def _jpg():
    buf = io.BytesIO()
    Image.new("RGB", (40, 30), (200, 10, 10)).save(buf, "JPEG")
    return buf.getvalue()


def q(sql, *args):
    with psycopg.connect(DSN) as conn:
        return conn.execute(sql, args).fetchall()


async def test_index_job_end_to_end(env, monkeypatch):
    tag = uuid.uuid4().hex[:10]
    tiktok_raw = [{"id": f"tt{tag}", "webVideoUrl": f"https://www.tiktok.com/@a/video/{tag}", "playCount": 1200,
                   "text": "cute lamp", "authorMeta": {"name": "lampshop", "fans": 10},
                   "videoMeta": {"coverUrl": "https://cdn.test/c.jpg", "duration": 12}, "shareCount": 3,
                   "createTimeISO": "2026-12-01T10:00:00.000Z"},
                  {"id": "7106886660419259690", "webVideoUrl": "https://www.tiktok.com/@x/video/1"}]  # already indexed
    meta_raw = [{"adArchiveID": f"9{int(tag, 16) % 10**12}", "pageName": "DZ Lamp Store", "isActive": True,
                 "startDate": 1764547200, "publisherPlatform": ["FACEBOOK"],
                 "snapshot": {"body": {"text": "Lampe LED livraison 69 wilayas"}, "ctaText": "Shop now",
                              "videos": [{"videoSdUrl": "https://fb.test/v.mp4?x=1", "videoPreviewImageUrl": "https://fb.test/p.jpg"}],
                              "images": [{"resizedImageUrl": "https://fb.test/i.jpg"}]}}]
    calls = []

    async def run_and_fetch(actor, body, on_start=None):
        calls.append(actor)
        if on_start:
            await on_start("run123")
        return (tiktok_raw, 0.0074) if actor == collect.TIKTOK_ACTOR else (meta_raw, None)

    jpg = _jpg()
    monkeypatch.setattr(collect, "run_and_fetch", run_and_fetch)
    monkeypatch.setattr(frames, "image_frame", lambda url: jpg if url else None)
    monkeypatch.setattr(frames, "tiktok_frames", lambda url, n=4: [(1.5, jpg), (4.5, jpg)])
    monkeypatch.setattr(frames, "download", lambda url, limit: b"bytes-of-" + url.encode())
    monkeypatch.setattr(frames, "mp4_frames", lambda data, n=4: [(2.0, jpg)])
    vec = [1.0] + [0.0] * 1023

    async def embed_prepared(jpegs):
        return [vec] * len(jpegs), 100 * len(jpegs), 0.0001

    monkeypatch.setattr(jina, "embed_prepared", embed_prepared)
    with psycopg.connect(DSN, autocommit=True) as conn:
        conn.execute("update profiles set role = 'admin' where id = %s", (env["alice"],))

    c = env["client"]
    try:
        r = await c.post("/index-jobs", json={"source": "tiktok", "keywords": [" lamp ", "lamp"], "hashtags": ["#lamp"],
                                              "profiles": [], "country": "", "per_source": 5}, headers=H())
        assert r.status_code == 200, r.text
        job = r.json()
        assert job["status"] == "queued" and job["keywords"] == ["lamp"] and job["hashtags"] == ["lamp"]
        assert job["country"] is None
        await queue.drain(timeout=20)
        row = q("select status, found, added, skipped, apify_run_id, error from index_jobs where id = %s", job["id"])[0]
        assert row == ("done", 2, 1, 1, "run123", None)
        assert q("select source, author, plays, index_job_id from items where id = %s", f"tt{tag}") == \
            [("tiktok", "lampshop", 1200, job["id"])]
        assert q("select t_seconds, thumb_path from frames where item_id = %s order by id", f"tt{tag}") == \
            [(0.0, f"tt{tag}_0.jpg"), (1.5, f"tt{tag}_1.jpg"), (4.5, f"tt{tag}_2.jpg")]
        assert q("select shares from tiktok_details where item_id = %s", f"tt{tag}") == [(3,)]

        r = await c.post("/index-jobs", json={"source": "meta", "keywords": ["lampe"], "country": "dz", "per_source": 5},
                         headers=H())
        mid = r.json()["id"]
        await queue.drain(timeout=20)
        ad = f"meta_{meta_raw[0]['adArchiveID']}"
        assert q("select status, added from index_jobs where id = %s", mid) == [("done", 1)]
        assert q("select market, countries, is_active, cta from meta_ad_details where item_id = %s", ad) == \
            [("DZ", ["DZ"], True, "Shop now")]
        kinds = q("select kind, stored_path like '%%.mp4' from ad_media where item_id = %s order by position", ad)
        assert [k for k, _ in kinds] == ["video", "poster", "image"] and kinds[0][1] is True
        # cover + 1 video frame + 1 ad image
        assert [t for (t,) in q("select t_seconds from frames where item_id = %s order by id", ad)] == [0.0, 2.0, None]
        uploads = {b for b, _ in env["uploads"]}
        assert uploads == {"thumbs", "ad-media"}
        usage = q("select provider, action, cost_usd::float from api_usage where user_id = %s order by id", env["alice"])
        assert ("apify", "index_tiktok", 0.0074) in usage            # real cost from Apify
        assert ("apify", "index_meta", 0.006) in usage               # estimate: Apify gave none
        assert calls == [collect.TIKTOK_ACTOR, collect.META_ACTOR]
    finally:
        with psycopg.connect(DSN, autocommit=True) as conn:
            conn.execute("delete from items where id in (%s, %s)", (f"tt{tag}", f"meta_{meta_raw[0]['adArchiveID']}"))
            conn.execute("delete from index_jobs where user_id = %s", (env["alice"],))


async def test_index_jobs_admin_only_and_validation(env):
    c = env["client"]
    r = await c.post("/index-jobs", json={"source": "tiktok", "keywords": ["x"], "per_source": 5}, headers=H())
    assert r.status_code == 404
    with psycopg.connect(DSN, autocommit=True) as conn:
        conn.execute("update profiles set role = 'admin' where id = %s", (env["alice"],))
    r = await c.post("/index-jobs", json={"source": "tiktok", "keywords": [" "], "per_source": 5}, headers=H())
    assert r.status_code == 400 and "keyword" in r.json()["message"]
    r = await c.post("/index-jobs", json={"source": "meta", "keywords": ["x"], "country": "DZA", "per_source": 5}, headers=H())
    assert r.status_code == 400
    r = await c.post("/index-jobs", json={"source": "meta", "keywords": ["x"], "per_source": 501}, headers=H())
    assert r.status_code == 400
