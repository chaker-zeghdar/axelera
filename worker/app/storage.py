"""Supabase Storage helpers (service role). Paths are stored in the database, never URLs."""
from .config import get_settings

_client = None


async def _storage():
    global _client
    if _client is None:
        from supabase import acreate_client

        s = get_settings()
        _client = await acreate_client(s.supabase_url, s.supabase_service_role_key.get_secret_value())
    return _client.storage


async def download(bucket: str, path: str) -> bytes:
    return await (await _storage()).from_(bucket).download(path)


async def upload(bucket: str, path: str, data: bytes, content_type: str = "image/jpeg") -> str:
    await (await _storage()).from_(bucket).upload(
        path, data, {"content-type": content_type, "upsert": "true"}
    )
    return path


async def signed_url(bucket: str, path: str, expires_in: int = 600) -> str:
    res = await (await _storage()).from_(bucket).create_signed_url(path, expires_in)
    return res["signedURL"] if "signedURL" in res else res["signedUrl"]
