"""Image embeddings through Jina, as in the Product Finder (pf/embed.py): same model, the image
prepared like the indexed frames (providers/images.py), vector normalised to length 1."""
import math

import httpx

from ..config import get_settings
from .base import ProviderError, retrying
from .images import prepare_b64

URL = "https://api.jina.ai/v1/embeddings"
TIMEOUT = 20.0
USD_PER_MILLION_TOKENS = 0.05  # estimate, for api_usage; Jina does not return a price


async def embed_image(image: bytes) -> tuple[list[float], int, float]:
    """→ (normalised 1024-d vector, tokens used, estimated cost in USD)."""
    s = get_settings()
    body = {"model": s.jina_model, "input": [{"image": prepare_b64(image)}]}
    headers = {"Authorization": f"Bearer {s.jina_api_key.get_secret_value()}"}
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async for attempt in retrying():
                with attempt:
                    r = await client.post(URL, json=body, headers=headers)
                    r.raise_for_status()
    except (httpx.HTTPError, ValueError) as e:
        raise ProviderError("jina") from e
    data = r.json()
    vec = data["data"][0]["embedding"]
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    tokens = int((data.get("usage") or {}).get("total_tokens") or 0)
    return [x / norm for x in vec], tokens, tokens * USD_PER_MILLION_TOKENS / 1e6


BATCH = 16


async def embed_prepared(jpegs: list[bytes]) -> tuple[list[list[float]], int, float]:
    """Already-prepared JPEGs (frames) → (normalised vectors, tokens, estimated cost), 16 per call."""
    import base64

    s = get_settings()
    headers = {"Authorization": f"Bearer {s.jina_api_key.get_secret_value()}"}
    vecs: list[list[float]] = []
    tokens = 0
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            for i in range(0, len(jpegs), BATCH):
                body = {"model": s.jina_model,
                        "input": [{"image": base64.b64encode(b).decode()} for b in jpegs[i:i + BATCH]]}
                async for attempt in retrying():
                    with attempt:
                        r = await client.post(URL, json=body, headers=headers)
                        r.raise_for_status()
                data = r.json()
                for d in sorted(data["data"], key=lambda d: d["index"]):
                    v = d["embedding"]
                    n = math.sqrt(sum(x * x for x in v)) or 1.0
                    vecs.append([x / n for x in v])
                tokens += int((data.get("usage") or {}).get("total_tokens") or 0)
    except (httpx.HTTPError, ValueError, KeyError) as e:
        raise ProviderError("jina") from e
    return vecs, tokens, tokens * USD_PER_MILLION_TOKENS / 1e6
