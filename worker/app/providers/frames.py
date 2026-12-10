"""Still images per item, as in the Product Finder (pf/frames.py): the cover, plus evenly spaced
frames from the video (yt-dlp for TikTok pages, a plain download for Meta's mp4 links), all
prepared like search photos (providers/images.py). Blocking code: call it in a thread."""
import io
import tempfile
from pathlib import Path

import httpx
from PIL import Image

from .images import prepare, to_jpeg_bytes

FRAMES_PER_VIDEO = 4
UA = {"User-Agent": "Mozilla/5.0"}
MAX_IMAGE_BYTES = 5 << 20
MAX_VIDEO_BYTES = 40 << 20


def download(url: str | None, limit: int) -> bytes | None:
    if not url:
        return None
    try:
        with httpx.stream("GET", url, headers=UA, timeout=60, follow_redirects=True) as r:
            r.raise_for_status()
            buf = bytearray()
            for chunk in r.iter_bytes(1 << 16):
                buf += chunk
                if len(buf) > limit:
                    return None
            return bytes(buf)
    except httpx.HTTPError:
        return None


def image_frame(url: str | None) -> bytes | None:
    """Cover or ad image → prepared JPEG, or None."""
    data = download(url, MAX_IMAGE_BYTES)
    if not data:
        return None
    try:
        return prepare(data)
    except Exception:
        return None


def _extract(path: Path, n: int) -> list[tuple[float, bytes]]:
    import cv2

    cap = cv2.VideoCapture(str(path))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    out = []
    for i in range(n):
        idx = int(total * (i + 0.5) / n)
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ok, frame = cap.read()
        if not ok:
            continue
        img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        out.append((round(idx / fps, 1), to_jpeg_bytes(img)))
    cap.release()
    return out


def tiktok_frames(page_url: str, n: int = FRAMES_PER_VIDEO) -> list[tuple[float, bytes]]:
    """Download the smallest version of the video with yt-dlp, return n frames."""
    import yt_dlp

    with tempfile.TemporaryDirectory() as tmp:
        opts = {
            "outtmpl": str(Path(tmp) / "v.%(ext)s"),
            "format": "best[vcodec!=none]",
            "format_sort": ["+size", "+br"],  # smallest file: we only need a few frames
            "socket_timeout": 30,
            "quiet": True,
            "no_warnings": True,
            "noprogress": True,
            "cachedir": False,  # the service's file system is read-only outside /tmp
        }
        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                ydl.download([page_url])
        except Exception:
            return []
        files = list(Path(tmp).glob("v.*"))
        return _extract(files[0], n) if files else []


def mp4_frames(data: bytes, n: int = FRAMES_PER_VIDEO) -> list[tuple[float, bytes]]:
    """Frames from an mp4 already downloaded (Meta ads: the same bytes are also stored)."""
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "v.mp4"
        path.write_bytes(data)
        return _extract(path, n)


def is_image(data: bytes) -> bool:
    try:
        Image.open(io.BytesIO(data)).verify()
        return True
    except Exception:
        return False
