import base64
import io

from PIL import Image

from app.providers.images import prepare, prepare_b64


def _png(w, h, mode="RGBA"):
    buf = io.BytesIO()
    Image.new(mode, (w, h), (200, 30, 30, 255) if mode == "RGBA" else 128).save(buf, "PNG")
    return buf.getvalue()


def test_large_image_shrinks_to_512_keeping_ratio():
    out = Image.open(io.BytesIO(prepare(_png(2000, 1000))))
    assert out.format == "JPEG" and out.mode == "RGB" and out.size == (512, 256)


def test_small_image_is_not_enlarged():
    assert Image.open(io.BytesIO(prepare(_png(300, 200, "L")))).size == (300, 200)


def test_b64_round_trip():
    assert base64.b64decode(prepare_b64(_png(10, 10)))[:2] == b"\xff\xd8"


def test_details_use_dashboard_shapes():
    from app.providers.apify import details_row

    r = details_row("aliexpress", "https://x", {
        "variants": [{"name": "Color", "values": ["Red", "Blue"]}],
        "shipping": [{"method": "AliExpress Standard", "fee": 2.5, "free": False, "days": "8–15", "from": "CN"},
                     {"method": "Cainiao", "fee": 0, "free": True, "days": "20–30"}],
        "supplier": {"name": "Shop", "country": "CN", "years": 3}, "sample": None})
    assert r["variants"] == [{"name": "Color", "options": ["Red", "Blue"]}]
    assert r["shipping"]["method"] == "AliExpress Standard" and r["shipping"]["days_min"] == 8
    assert r["shipping"]["days_max"] == 15 and r["shipping"]["cost_usd"] == 2.5 and len(r["shipping"]["options"]) == 2
    assert r["supplier"]["location"] == "CN" and r["sample"] is None
