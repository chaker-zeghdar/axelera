"""Image preparation, identical to the Product Finder (pf/frames.py): RGB, longest side at most
512 px, JPEG quality 85. Search photos must go through the same steps as the indexed frames,
or their embeddings drift apart."""
import base64
import io

from PIL import Image, ImageOps

MAX_SIDE = 512


def to_jpeg_bytes(img: Image.Image) -> bytes:
    img = img.convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    return buf.getvalue()


def prepare(data: bytes) -> bytes:
    """Any uploaded image → the JPEG the embedding model sees.
    EXIF rotation is applied first (the dashboard strips EXIF, older uploads may not)."""
    img = Image.open(io.BytesIO(data))
    img = ImageOps.exif_transpose(img) or img
    return to_jpeg_bytes(img)


def prepare_b64(data: bytes) -> str:
    return base64.b64encode(prepare(data)).decode()
