"""Shared bits for provider calls: one error type the routes turn into 502, and retries."""
import httpx
from tenacity import AsyncRetrying, retry_if_exception, stop_after_attempt, wait_exponential


class ProviderError(Exception):
    """A provider failed after retries. `message` is safe to show (plain words, no secrets)."""

    def __init__(self, provider: str, message: str = "The provider did not answer. Please try again."):
        super().__init__(f"{provider}: {message}")
        self.provider, self.message = provider, message


def _retryable(e: BaseException) -> bool:
    if isinstance(e, httpx.TransportError):
        return True
    if isinstance(e, httpx.HTTPStatusError):
        return e.response.status_code == 429 or e.response.status_code >= 500
    return False


def retrying() -> AsyncRetrying:
    """2 retries (3 attempts) with exponential backoff, only for network errors, 429 and 5xx."""
    return AsyncRetrying(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=8),
        retry=retry_if_exception(_retryable),
        reraise=True,
    )
