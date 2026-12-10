"""In-process background work: a bounded search queue and "single flight" for paid lookups.

- `submit_search` runs at most `search_concurrency` (4) search jobs at once.
- `single_flight` runs one coroutine per key: a second caller with the same key waits for the
  same result instead of paying twice. The work is shielded, so it finishes (and caches its
  result) even when the caller gives up, e.g. the dashboard's 60 s proxy timeout.
"""
import asyncio
from collections.abc import Awaitable, Callable
from typing import Any

from ..config import get_settings

_tasks: set[asyncio.Task] = set()
_inflight: dict[str, asyncio.Task] = {}
_search_sems: dict[int, asyncio.Semaphore] = {}


def _keep(task: asyncio.Task) -> asyncio.Task:
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)
    return task


def submit_search(job: Callable[[], Awaitable[Any]]) -> asyncio.Task:
    sem = _search_sems.setdefault(id(asyncio.get_running_loop()),
                                  asyncio.Semaphore(get_settings().search_concurrency))

    async def run():
        async with sem:
            await job()

    return _keep(asyncio.create_task(run()))


async def single_flight(key: str, make: Callable[[], Awaitable[Any]]) -> Any:
    task = _inflight.get(key)
    if task is None:
        task = _keep(asyncio.create_task(make()))
        _inflight[key] = task
        task.add_done_callback(lambda _t, k=key: _inflight.pop(k, None))
    return await asyncio.shield(task)


async def drain(timeout: float = 5) -> None:
    """Tests and shutdown: wait for background tasks."""
    if _tasks:
        await asyncio.wait(list(_tasks), timeout=timeout)
