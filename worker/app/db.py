"""Async psycopg pool (Supabase session pooler) and small query helpers."""
from contextlib import asynccontextmanager
from typing import Any

from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool

from .config import get_settings

_pool: AsyncConnectionPool | None = None


async def open_pool() -> None:
    global _pool
    if _pool is None:
        _pool = AsyncConnectionPool(
            get_settings().supabase_db_url.get_secret_value(),
            min_size=1,
            max_size=10,
            kwargs={"row_factory": dict_row, "autocommit": True, "prepare_threshold": None},
            open=False,
        )
        # Don't block start-up on the database: /health reports db=false until it is reachable.
        await _pool.open(wait=False)


async def close_pool() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


def pool() -> AsyncConnectionPool:
    if _pool is None:
        raise RuntimeError("Database pool is not open")
    return _pool


@asynccontextmanager
async def transaction():
    """`async with transaction() as conn:` — commits on success, rolls back on error."""
    async with pool().connection() as conn:
        async with conn.transaction():
            yield conn


async def fetchall(sql: str, *args: Any) -> list[dict]:
    async with pool().connection() as conn:
        cur = await conn.execute(sql, args or None)
        return await cur.fetchall()


async def fetchone(sql: str, *args: Any) -> dict | None:
    async with pool().connection() as conn:
        cur = await conn.execute(sql, args or None)
        return await cur.fetchone()


async def execute(sql: str, *args: Any) -> None:
    async with pool().connection() as conn:
        await conn.execute(sql, args or None)


async def ping() -> bool:
    try:
        async with pool().connection(timeout=5) as conn:
            cur = await conn.execute("select 1")
            return (await cur.fetchone()) is not None
    except Exception:
        return False
