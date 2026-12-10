"""The file → row conversions of scripts/migrate_files.py (no database needed)."""
import array
import json
import struct

from scripts.migrate_files import (
    details_key, item_row, media_name, meta_row, price_tiers, read_npy, store_rows, supplier_rows,
    tiktok_row,
)


def test_read_npy(tmp_path):
    header = "{'descr': '<f4', 'fortran_order': False, 'shape': (2, 3), }"
    header += " " * (64 - 10 - len(header) - 1) + "\n"
    data = struct.pack("<6f", 1, 2, 3, 4, 5, 6)
    f = tmp_path / "v.npy"
    f.write_bytes(b"\x93NUMPY\x01\x00" + len(header).to_bytes(2, "little") + header.encode() + data)
    vecs, rows, cols = read_npy(f)
    assert (rows, cols) == (2, 3) and vecs[3:6].tolist() == [4, 5, 6]


def test_old_tiktok_record_without_source():
    v = {"id": "71", "url": "u", "plays": "3600000", "created": "2022-06-08T15:09:57.000Z",
         "text": "short", "fullText": "full text"}
    row = item_row(v)
    assert row[1] == "tiktok" and row[4] == "full text" and row[6] == 3600000
    assert row[7].year == 2022 and json.loads(row[8])["id"] == "71"
    assert tiktok_row({"id": "71", "duration": 29, "hashtags": []})[6:8] == (29, None)


def test_meta_market_goes_into_countries():
    dz = meta_row({"id": "meta_1", "market": "DZ", "countries": [], "created": "2026-05-04", "days": 4})
    assert dz[7] == ["DZ"] and dz[18] == "DZ" and str(dz[3]) == "2026-05-04" and dz[5] == 4
    world = meta_row({"id": "meta_2", "market": "ALL", "countries": []})
    assert world[7] is None and world[18] == "ALL"
    assert meta_row({"id": "meta_old"})[18] == "ALL"  # ads indexed before regions existed


def test_meta_cards_keep_storage_path():
    row = meta_row({"id": "meta_3", "saved": {"cards": [{"title": "t", "image": "/media/a.jpg", "ctaText": "Shop"}]}})
    cards = json.loads(row[17])
    assert cards == [{"title": "t", "body": None, "link": None, "linkDescription": None,
                      "ctaText": "Shop", "image_path": "a.jpg"}]


def test_media_name():
    assert media_name("/media/x.mp4") == "x.mp4"
    assert media_name("https://cdn/x.mp4") is None and media_name(None) is None


def test_price_tiers_use_dashboard_shape():
    assert price_tiers([{"min": 3, "max": 49, "price": 1.9}, {"min": 500, "max": None, "price": 1.78}]) == [
        {"min_qty": 3, "max_qty": 49, "price_usd": 1.9},
        {"min_qty": 500, "max_qty": None, "price_usd": 1.78},
    ]
    assert price_tiers([]) is None and price_tiers([{"min": 1, "price": None}]) is None


def test_supplier_rows():
    rows = supplier_rows("abc", "1688", [
        {"url": "https://detail.1688.com/offer/1.html", "title": "x", "price": 1.62, "moq": 5,
         "image": "https://img/1.jpg", "supplier": "s", "years": 1, "badge": "manufacturer",
         "currency": "USD", "unusual": 7},
        {"title": "no url → skipped"},
    ])
    assert len(rows) == 1
    r = rows[0]
    assert r[0] == "legacy:abc" and r[1] == "1688" and r[2] == 1 and r[5] == 1.62
    assert r[19] == ["https://img/1.jpg"] and json.loads(r[21]) == {"unusual": 7}


def test_store_rows_and_details_key():
    rows = store_rows("k", [{"title": "t", "url": "u", "source": "Sephora", "price": "$20*", "priceNum": 20.0}])
    assert rows[0][:3] == ("legacy:k", "legacy", 1) and rows[0][5] == "Sephora" and rows[0][9] == 20.0
    # same key as pf/details.py: sha256(f"{site}|{url}")[:24]
    assert details_key("alibaba", "https://x") == __import__("hashlib").sha256(b"alibaba|https://x").hexdigest()[:24]
