"""Settings from the environment, plus app_settings rows cached for 5 minutes."""
import json
import time
from functools import lru_cache
from typing import Any

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str = ""
    supabase_service_role_key: SecretStr = SecretStr("")
    supabase_db_url: SecretStr = SecretStr("")
    worker_shared_secret: SecretStr = SecretStr("")

    jina_api_key: SecretStr = SecretStr("")
    jina_model: str = "jina-embeddings-v5-omni-small"
    apify_token: SecretStr = SecretStr("")
    serpapi_key: SecretStr = SecretStr("")
    llm_api_key: SecretStr = SecretStr("")
    llm_model: str = ""

    rate_limit_per_minute: int = 10
    search_concurrency: int = 4
    index_concurrency: int = 1


@lru_cache
def get_settings() -> Settings:
    return Settings()


# ---- app_settings table (usd_to_dzd, score_weights, likely_match_threshold, min_sellers_for_stats)

APP_SETTINGS_TTL = 300.0
_cache: dict[str, Any] = {}
_cache_at = 0.0


async def app_setting(key: str, default: Any = None) -> Any:
    """Value of one app_settings row (jsonb), re-read from the database every 5 minutes."""
    global _cache, _cache_at
    if time.monotonic() - _cache_at > APP_SETTINGS_TTL:
        from . import db

        rows = await db.fetchall("select key, value from app_settings")
        _cache = {r["key"]: _decode(r["value"]) for r in rows}
        _cache_at = time.monotonic()
    return _cache.get(key, default)


def _decode(v: Any) -> Any:
    return json.loads(v) if isinstance(v, str) else v


def clear_app_settings_cache() -> None:
    global _cache_at
    _cache_at = 0.0
