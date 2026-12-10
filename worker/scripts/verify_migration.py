"""Check the migration: photos must give the same top results in Postgres (match_frames) as in
the old app (cosine over vectors.npy, best frame per item, top 200 frames like pf/store.py).

    python -m scripts.verify_migration --data /opt/product-finder/data photo1.jpg photo2.jpg photo3.jpg

The same Jina vector is used for both sides, so only the storage/search is compared.
Costs a few Jina tokens per photo. Needs JINA_API_KEY and SUPABASE_DB_URL (or --dsn).
"""
import argparse
import asyncio
import base64
import heapq
import json
import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.migrate_files import read_npy, vector_literal  # noqa: E402

TOP = 10


def embed(path: Path, key: str, model: str) -> list[float]:
    r = httpx.post(
        "https://api.jina.ai/v1/embeddings",
        headers={"Authorization": f"Bearer {key}"},
        json={"model": model, "input": [{"image": base64.b64encode(path.read_bytes()).decode()}]},
        timeout=60,
    )
    r.raise_for_status()
    v = r.json()["data"][0]["embedding"]
    n = sum(x * x for x in v) ** 0.5
    return [x / n for x in v]


def old_top(q, vecs, rows, cols, frames, videos, source="all", market=None, top_frames=200):
    """pf/store.py search(): filters first, then the 200 best frames, best frame per item."""
    def ok(v):
        src = v.get("source", "tiktok")
        if source != "all" and src != source:
            return False
        return not (market and src == "meta" and v.get("market", "ALL") != market)
    keep = [ok(videos[f["video"]]) for f in frames]
    scores = ((sum(a * b for a, b in zip(q, vecs[i * cols:(i + 1) * cols])), i) for i in range(rows) if keep[i])
    best = {}
    for s, i in heapq.nlargest(top_frames, scores):
        best.setdefault(frames[i]["video"], s)
    return sorted(best.items(), key=lambda kv: -kv[1])[:TOP]


async def new_top(dsn, q, source="all", market=None):
    import psycopg
    async with await psycopg.AsyncConnection.connect(dsn, prepare_threshold=None) as conn:
        cur = await conn.execute(
            "select item_id, score from match_frames(%s::extensions.vector, %s, %s, 300, %s)",
            (vector_literal(q), source, TOP, market))
        return [(r[0], float(r[1])) for r in await cur.fetchall()]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=Path("/opt/product-finder/data"))
    ap.add_argument("--dsn")
    ap.add_argument("--source", default="all", choices=["all", "tiktok", "meta"])
    ap.add_argument("--market", help="DZ, ALL… (Meta ads only); default: all regions")
    ap.add_argument("photos", nargs="+", type=Path)
    a = ap.parse_args()
    from app.config import get_settings
    s = get_settings()
    dsn = a.dsn or s.supabase_db_url.get_secret_value()
    frames = json.loads((a.data / "frames.json").read_text())
    videos = json.loads((a.data / "videos.json").read_text())
    vecs, rows, cols = read_npy(a.data / "vectors.npy")
    all_ok = True
    for photo in a.photos:
        q = embed(photo, s.jina_api_key.get_secret_value(), s.jina_model)
        old = old_top(q, vecs, rows, cols, frames, videos, a.source, a.market)
        new = asyncio.run(new_top(dsn, q, a.source, a.market))
        same = len({k for k, _ in old} & {k for k, _ in new})
        # Rank by rank the scores must match; items with exactly equal scores (the same image
        # in two ads) may swap places.
        scores_match = all(abs(o[1] - n[1]) < 1e-4 for o, n in zip(old, new))
        first = old[0][0] == new[0][0] or abs(old[0][1] - new[0][1]) < 1e-4
        ok = scores_match and same >= TOP - 1
        all_ok &= ok
        print(f"[{a.source}/{a.market or 'any'}] {photo.name}: top-{TOP} overlap {same}/{TOP}, same #1: {first}"
              f" (old {old[0][1]:.4f} vs new {new[0][1]:.4f}) {'OK' if ok else 'DIFFERENT'}")
        if not ok:
            for (oi, os_), (ni, ns) in zip(old, new):
                print(f"   old {oi:<28}{os_:.4f}   new {ni:<28}{ns:.4f}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
