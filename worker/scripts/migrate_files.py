"""One-time move of the Product Finder's files into Supabase (SUPABASE_WORKFLOW.md §3).

    python -m scripts.migrate_files --data /opt/product-finder/data [--dry-run] [--skip-upload]

Idempotent: rows that already exist are skipped (on conflict do nothing; frames and ad_media
are only written for items that have none yet), uploads skip files already in the bucket.

  videos.json            → items + tiktok_details / meta_ad_details (raw = the full record;
                           market DZ/ALL → meta_ad_details.market, needs migration 0004)
  media/*                → bucket ad-media      → ad_media.stored_path
  thumbs/*               → bucket thumbs        → frames.thumb_path
  frames.json+vectors.npy→ frames (row i of vectors.npy = frame i)
  suppliers_cache/       → supplier_offers      (image_hash = 'legacy:<old key>')
  lens_cache/            → store_results        (image_hash = 'legacy:<old key>')
  details_cache/         → supplier_offer_details (URL recovered from the supplier caches)

Old cache keys are truncated sha256 values of the old app's photos, so they can never equal a
new search's image_hash: they are kept for the record only. details_cache is keyed by URL, so
those rows stay useful.

Needs SUPABASE_DB_URL (and SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY for uploads) in .env.
"""
import argparse
import array
import ast
import asyncio
import hashlib
import json
import math
import sys
from datetime import date, datetime
from pathlib import Path

BATCH = 500
DIM = 1024


# ---------------------------------------------------------------- reading the files

def read_npy(path: Path) -> tuple[array.array, int, int]:
    """Minimal .npy reader (float32, C order, 2-D): no numpy needed."""
    raw = path.read_bytes()
    if raw[:6] != b"\x93NUMPY":
        raise ValueError(f"{path} is not a .npy file")
    major = raw[6]
    if major == 1:
        hlen, start = int.from_bytes(raw[8:10], "little"), 10
    else:
        hlen, start = int.from_bytes(raw[8:12], "little"), 12
    header = ast.literal_eval(raw[start:start + hlen].decode("latin1"))
    if header["descr"] not in ("<f4", "=f4") or header["fortran_order"]:
        raise ValueError(f"unsupported .npy layout: {header}")
    rows, cols = header["shape"]
    data = array.array("f")
    data.frombytes(raw[start + hlen:start + hlen + rows * cols * 4])
    if sys.byteorder != "little":
        data.byteswap()
    return data, rows, cols


def vec_row(data: array.array, i: int, cols: int = DIM) -> list[float]:
    return data[i * cols:(i + 1) * cols].tolist()


def media_name(path: str | None) -> str | None:
    """'/media/abc.jpg' → 'abc.jpg' (the Storage path inside the bucket)."""
    if not path or not path.startswith("/media/"):
        return None
    return path.removeprefix("/media/")


def _date(s):
    if not s:
        return None
    try:
        return date.fromisoformat(str(s)[:10])
    except ValueError:
        return None


def _ts(s):
    if not s:
        return None
    s = str(s)
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")) if "T" in s else datetime.fromisoformat(s[:10] + "T00:00:00+00:00")
    except ValueError:
        return None


def _int(x):
    try:
        return None if x is None or x == "" else int(x)
    except (TypeError, ValueError):
        return None


def _num(x):
    try:
        f = float(x)
        return None if math.isnan(f) else f
    except (TypeError, ValueError):
        return None


# ---------------------------------------------------------------- mapping to rows

def item_row(v: dict) -> tuple:
    source = v.get("source") or "tiktok"   # old TikTok records have no "source" key
    return (
        v["id"], source, v.get("url") or "", v.get("author"),
        v.get("fullText") or v.get("text"), v.get("cover"),
        _int(v.get("plays")) or 0, _ts(v.get("created")), json.dumps(v, ensure_ascii=False),
    )


def tiktok_row(v: dict) -> tuple:
    return (
        v["id"], v.get("videoId"), _int(v.get("likes")), _int(v.get("comments")),
        _int(v.get("shares")), _int(v.get("saves")), _int(v.get("duration")),
        v.get("hashtags") or None, v.get("music"), v.get("authorName"),
        _int(v.get("authorFans")), v.get("authorAvatar"),
    )


def meta_row(v: dict) -> tuple:
    countries = list(v.get("countries") or [])
    # Ads indexed with an Ad Library country filter (market = DZ…) did run there.
    market = v.get("market")
    if market and market != "ALL" and market not in countries:
        countries.append(market)
    saved = v.get("saved") or {}
    cards = [
        {**{k: c.get(k) for k in ("title", "body", "link", "linkDescription", "ctaText")},
         "image_path": media_name(c.get("image"))}
        for c in saved.get("cards") or []
    ]
    return (
        v["id"], v.get("adId"), v.get("active"), _date(v.get("created")), _date(v.get("endDate")),
        _int(v.get("days")), v.get("platforms") or None, countries or None, v.get("cta"),
        v.get("title") or None, v.get("caption") or None, v.get("linkDescription") or None,
        v.get("link"), v.get("format"), v.get("pageUrl"), _int(v.get("pageLikes")),
        v.get("pageAvatar"), json.dumps(cards, ensure_ascii=False) if cards else None,
        market or "ALL",
    )


def media_rows(v: dict, media_dir: Path) -> list[tuple]:
    """(item_id, kind, original_url, stored_path, bytes, position) for every saved file."""
    saved = v.get("saved") or {}
    out, pos = [], 0

    def add(kind, path):
        nonlocal pos
        name = media_name(path)
        if name and (media_dir / name).exists():
            out.append((v["id"], kind, None, name, (media_dir / name).stat().st_size, pos))
            pos += 1

    for vid in saved.get("videos") or []:
        add("video", vid.get("src"))
        add("poster", vid.get("poster"))
    for img in saved.get("images") or []:
        add("image", img)
    for card in saved.get("cards") or []:
        add("card_image", card.get("image"))
    return out


def supplier_rows(key: str, site: str, offers: list[dict]) -> list[tuple]:
    rows = []
    for rank, o in enumerate(offers, 1):
        if not o.get("url"):
            continue
        known = {"title", "price", "priceMax", "originalPrice", "discount", "moq", "sold", "rating",
                 "reviews", "supplier", "supplierUrl", "location", "years", "badge", "similarity",
                 "image", "images", "specs", "url", "currency"}
        images = o.get("images") or ([o["image"]] if o.get("image") else None)
        extra = {k: val for k, val in o.items() if k not in known}
        rows.append((
            f"legacy:{key}", site, rank, o["url"], o.get("title"), _num(o.get("price")),
            _num(o.get("priceMax")), _num(o.get("originalPrice")), _int(o.get("discount")),
            _int(o.get("moq")), _int(o.get("sold")), _num(o.get("rating")), _int(o.get("reviews")),
            o.get("supplier"), o.get("supplierUrl"), o.get("location"), _int(o.get("years")),
            o.get("badge"), _num(o.get("similarity")), images,
            json.dumps(o["specs"], ensure_ascii=False) if o.get("specs") is not None else None,
            json.dumps(extra, ensure_ascii=False) if extra else None,
        ))
    return rows


def store_rows(key: str, stores: list[dict]) -> list[tuple]:
    return [
        (f"legacy:{key}", "legacy", rank, s.get("title"), s.get("url"), s.get("source"), s.get("icon"),
         s.get("image"), s.get("price"), _num(s.get("priceNum")), s.get("currency"), s.get("inStock"))
        for rank, s in enumerate(stores, 1)
    ]


def price_tiers(tiers) -> list[dict] | None:
    """Old {min, max, price} → the dashboard's PriceTier {min_qty, max_qty, price_usd}."""
    if not tiers:
        return None
    out = []
    for t in tiers:
        if _num(t.get("price")) is None:
            continue
        out.append({"min_qty": _int(t.get("min")) or 1, "max_qty": _int(t.get("max")), "price_usd": _num(t["price"])})
    return out or None


def details_row(url: str, site: str, d: dict) -> tuple:
    j = lambda x: json.dumps(x, ensure_ascii=False) if x is not None else None  # noqa: E731
    return (
        url, site, d.get("title"), d.get("images") or None, d.get("video"),
        j(price_tiers(d.get("tiers"))), _int(d.get("moq")), d.get("unit"), j(d.get("variants")),
        _int(d.get("skuCount")), _int(d.get("stock")), _int(d.get("sold")), j(d.get("specs")),
        j(d.get("shipping")), j(d.get("sample")), d.get("services") or None, j(d.get("supplier")),
        j(d.get("reviews")),
    )


def details_key(site: str, url: str) -> str:
    """Same key the old app used for details_cache file names (pf/details.py)."""
    return hashlib.sha256(f"{site}|{url}".encode()).hexdigest()[:24]


# ---------------------------------------------------------------- SQL

SQL = {
    "items": """insert into items (id, source, url, author, text, cover_url, plays, created, raw)
                values (%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict (id) do nothing""",
    "tiktok": """insert into tiktok_details (item_id, video_id, likes, comments, shares, saves, duration_s,
                 hashtags, music, author_name, author_fans, author_avatar)
                 values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict (item_id) do nothing""",
    "meta": """insert into meta_ad_details (item_id, ad_archive_id, is_active, start_date, end_date,
               days_running, platforms, countries, cta, title, caption, link_description, landing_url,
               display_format, page_url, page_likes, page_avatar, cards, market)
               values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
               on conflict (item_id) do update set market = excluded.market
               where meta_ad_details.market is null""",
    "media": """insert into ad_media (item_id, kind, original_url, stored_path, bytes, position)
                values (%s,%s,%s,%s,%s,%s)""",
    "frames": """insert into frames (item_id, t_seconds, thumb_path, embedding) values (%s,%s,%s,%s)""",
    "offers": """insert into supplier_offers (image_hash, site, rank, product_url, title, price_usd,
                 price_max_usd, original_price_usd, discount_pct, moq, sold, rating, reviews, supplier_name,
                 supplier_url, supplier_location, supplier_years, badge, similarity, images, specs, extra)
                 values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
    "stores": """insert into store_results (image_hash, country, rank, title, url, shop, shop_icon, image_url,
                 price_text, price_value, currency, in_stock) values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
    "details": """insert into supplier_offer_details (product_url, site, title, images, video_url, price_tiers,
                  moq, unit, variants, sku_count, stock, sold, specs, shipping, sample, services, supplier, reviews)
                  values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                  on conflict (product_url) do nothing""",
}


def vector_literal(v: list[float]) -> str:
    return "[" + ",".join(f"{x:.7g}" for x in v) + "]"


# ---------------------------------------------------------------- the migration

def load(data: Path) -> dict:
    videos = json.loads((data / "videos.json").read_text())
    frames = json.loads((data / "frames.json").read_text())
    vecs, rows, cols = read_npy(data / "vectors.npy")
    assert rows == len(frames), f"vectors.npy has {rows} rows but frames.json has {len(frames)} entries"
    assert cols == DIM, f"vectors are {cols}-dimensional, expected {DIM}"
    bad = [i for i in range(0, rows, max(1, rows // 200)) if abs(math.sqrt(sum(x * x for x in vec_row(vecs, i, cols))) - 1) > 1e-3]
    assert not bad, f"vectors not normalised, e.g. row {bad[0]}"
    orphans = {f["video"] for f in frames} - set(videos)
    assert not orphans, f"{len(orphans)} frames point to unknown items, e.g. {next(iter(orphans))}"
    return {"videos": videos, "frames": frames, "vecs": vecs}


def plan(data: Path, d: dict) -> dict:
    videos, frames = d["videos"], d["frames"]
    media_dir = data / "media"
    p = {
        "items": [item_row(v) for v in videos.values()],
        "tiktok": [tiktok_row(v) for v in videos.values() if (v.get("source") or "tiktok") == "tiktok"],
        "meta": [meta_row(v) for v in videos.values() if v.get("source") == "meta"],
        "media": [r for v in videos.values() if v.get("source") == "meta" for r in media_rows(v, media_dir)],
        "offers": [], "stores": [], "details": [],
    }
    urls_by_key = {}
    for f in sorted((data / "suppliers_cache").glob("*.json")):
        key, _, site = f.stem.rpartition("_")
        offers = json.loads(f.read_text())
        p["offers"] += supplier_rows(key, site, offers)
        for o in offers:
            if o.get("url"):
                urls_by_key[details_key(site, o["url"])] = (site, o["url"])
    for f in sorted((data / "lens_cache").glob("*.json")):
        p["stores"] += store_rows(f.stem, json.loads(f.read_text()))
    p["details_unmatched"] = 0
    for f in sorted((data / "details_cache").glob("*.json")):
        hit = urls_by_key.get(f.stem)
        if hit:
            p["details"].append(details_row(hit[1], hit[0], json.loads(f.read_text())))
        else:
            p["details_unmatched"] += 1
    p["frame_count"] = len(frames)
    p["thumbs"] = sorted({f["thumb"] for f in frames if (data / "thumbs" / f["thumb"]).exists()})
    p["thumbs_missing"] = sum(1 for f in frames if not (data / "thumbs" / f["thumb"]).exists())
    p["media_files"] = sorted({r[3] for r in p["media"]})
    return p


async def write_db(dsn: str, data: Path, d: dict, p: dict) -> None:
    import psycopg

    async with await psycopg.AsyncConnection.connect(dsn, prepare_threshold=None) as conn:
        async def many(sql, rows, label):
            for i in range(0, len(rows), BATCH):
                async with conn.transaction():
                    async with conn.cursor() as cur:
                        await cur.executemany(sql, rows[i:i + BATCH])
            print(f"  {label}: {len(rows)} rows sent")

        await many(SQL["items"], p["items"], "items")
        await many(SQL["tiktok"], p["tiktok"], "tiktok_details")
        await many(SQL["meta"], p["meta"], "meta_ad_details")

        # ad_media and frames have no natural key: only write them for items that have none yet.
        have_media = {r[0] for r in await (await conn.execute("select distinct item_id from ad_media")).fetchall()}
        await many(SQL["media"], [r for r in p["media"] if r[0] not in have_media], "ad_media (new)")

        have_frames = {r[0] for r in await (await conn.execute("select distinct item_id from frames")).fetchall()}
        vecs, rows = d["vecs"], []
        for i, f in enumerate(d["frames"]):
            if f["video"] in have_frames:
                continue
            thumb = f["thumb"] if (data / "thumbs" / f["thumb"]).exists() else None
            rows.append((f["video"], f.get("t"), thumb, vector_literal(vec_row(vecs, i))))
        await many(SQL["frames"], rows, "frames (new)")

        # Caches: replace only the legacy rows, so a re-run doesn't duplicate them.
        async with conn.transaction():
            await conn.execute("delete from supplier_offers where image_hash like 'legacy:%%'")
            await conn.execute("delete from store_results where image_hash like 'legacy:%%'")
        await many(SQL["offers"], p["offers"], "supplier_offers (legacy cache)")
        await many(SQL["stores"], p["stores"], "store_results (legacy cache)")
        await many(SQL["details"], p["details"], "supplier_offer_details")

        await conn.execute("analyze public.frames")
        print("  analyze public.frames: done")


async def upload_all(data: Path, p: dict, concurrency: int = 12) -> None:
    """Upload thumbs/ and media/ with the same names; files already in the bucket are skipped."""
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from app.config import get_settings
    from supabase import acreate_client

    s = get_settings()
    client = await acreate_client(s.supabase_url, s.supabase_service_role_key.get_secret_value())
    sem = asyncio.Semaphore(concurrency)

    async def existing(bucket):
        names, offset = set(), 0
        while True:
            page = await client.storage.from_(bucket).list("", {"limit": 1000, "offset": offset})
            names |= {o["name"] for o in page}
            if len(page) < 1000:
                return names
            offset += 1000

    async def put(bucket, folder, name, ctype):
        async with sem:
            for attempt in range(3):
                try:
                    await client.storage.from_(bucket).upload(
                        name, (data / folder / name).read_bytes(), {"content-type": ctype, "upsert": "true"})
                    return True
                except Exception:
                    await asyncio.sleep(2 * (attempt + 1))
            return False

    for bucket, folder, names in (("thumbs", "thumbs", p["thumbs"]), ("ad-media", "media", p["media_files"])):
        have = await existing(bucket)
        todo = [n for n in names if n not in have]
        ctype = lambda n: "video/mp4" if n.endswith(".mp4") else "image/jpeg"  # noqa: E731
        ok = await asyncio.gather(*(put(bucket, folder, n, ctype(n)) for n in todo))
        print(f"  {bucket}: {len(have)} already there, {sum(ok)} uploaded, {len(ok) - sum(ok)} failed")


async def report(dsn: str, d: dict, p: dict) -> bool:
    import psycopg

    want = {
        "items": len(d["videos"]),
        "tiktok_details": len(p["tiktok"]),
        "meta_ad_details": len(p["meta"]),
        "ad_media": len(p["media"]),
        "frames": p["frame_count"],
        "supplier_offers": len(p["offers"]),
        "store_results": len(p["stores"]),
        "supplier_offer_details": len(p["details"]),
    }
    where = {"supplier_offers": "image_hash like 'legacy:%%'", "store_results": "image_hash like 'legacy:%%'"}
    ok = True
    async with await psycopg.AsyncConnection.connect(dsn, prepare_threshold=None) as conn:
        print(f"\n  {'table':<24}{'files':>8}{'database':>10}")
        for table, n in want.items():
            sql = f"select count(*) from {table}" + (f" where {where[table]}" if table in where else "")
            got = (await (await conn.execute(sql)).fetchone())[0]
            flag = "" if got >= n else "  ← MISSING"
            ok &= got >= n
            print(f"  {table:<24}{n:>8}{got:>10}{flag}")
    return ok


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", type=Path, default=Path("/opt/product-finder/data"))
    ap.add_argument("--dry-run", action="store_true", help="read and check the files, write nothing")
    ap.add_argument("--skip-upload", action="store_true", help="database only, no Storage uploads")
    ap.add_argument("--dsn", help="Postgres URL (default: SUPABASE_DB_URL from .env)")
    a = ap.parse_args()

    d = load(a.data)
    p = plan(a.data, d)
    print(f"Read {a.data}:")
    print(f"  items {len(p['items'])} (tiktok {len(p['tiktok'])}, meta {len(p['meta'])}), frames {p['frame_count']} (1024-d, normalised)")
    print(f"  ad_media {len(p['media'])} rows / {len(p['media_files'])} files, thumbs {len(p['thumbs'])} files"
          f" ({p['thumbs_missing']} frames without a thumb file)")
    print(f"  supplier_offers {len(p['offers'])}, store_results {len(p['stores'])}, "
          f"supplier_offer_details {len(p['details'])} ({p['details_unmatched']} details files with no known URL)")
    if a.dry_run:
        print("Dry run: nothing written.")
        return 0

    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from app.config import get_settings

    dsn = a.dsn or get_settings().supabase_db_url.get_secret_value()
    if not dsn:
        print("SUPABASE_DB_URL is not set (or pass --dsn).")
        return 2
    print("Writing the database:")
    asyncio.run(write_db(dsn, a.data, d, p))
    if not a.skip_upload:
        print("Uploading to Storage:")
        asyncio.run(upload_all(a.data, p))
    ok = asyncio.run(report(dsn, d, p))
    print("\nAll counts match." if ok else "\nSome rows are missing: see above.")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
