"""Per-user token bucket, in memory (one worker process)."""
import time

from .config import get_settings
from .errors import ApiError


class TokenBucket:
    def __init__(self, per_minute: int):
        self.capacity = float(per_minute)
        self.rate = per_minute / 60.0
        self._buckets: dict[str, tuple[float, float]] = {}

    def allow(self, key: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        tokens, last = self._buckets.get(key, (self.capacity, now))
        tokens = min(self.capacity, tokens + (now - last) * self.rate)
        if tokens < 1:
            self._buckets[key] = (tokens, now)
            return False
        self._buckets[key] = (tokens - 1, now)
        return True


_bucket: TokenBucket | None = None


def bucket() -> TokenBucket:
    global _bucket
    if _bucket is None:
        _bucket = TokenBucket(get_settings().rate_limit_per_minute)
    return _bucket


def reset() -> None:
    global _bucket
    _bucket = None


def check(user_id: str) -> None:
    if not bucket().allow(user_id):
        raise ApiError(429)
