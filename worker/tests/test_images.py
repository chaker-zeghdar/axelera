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
