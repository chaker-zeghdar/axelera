"""AXELERA worker: FastAPI app, routers, /health, error handlers."""
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from . import db, errors, logs
from .jobs import index_job, queue, scores_job, search_job
from .models import Health
from .routes import index_jobs, products, scores, search, stores, suppliers

log = logs.setup()


@asynccontextmanager
async def lifespan(_: FastAPI):
    await db.open_pool()
    try:
        n = await search_job.reset_stuck() + await index_job.reset_stuck()
        if n:
            log.info("reset stuck searches/index jobs", extra={"job": f"reset:{n}"})
    except Exception:
        log.error("could not reset stuck searches (database down?)")
    from apscheduler.schedulers.asyncio import AsyncIOScheduler

    scheduler = AsyncIOScheduler(timezone="UTC")

    async def hourly_scores():
        try:
            await scores_job.refresh()
        except Exception as e:
            log.error("scheduled scores failed", extra={"err": type(e).__name__})

    # Every hour, plus once shortly after start-up.
    scheduler.add_job(hourly_scores, "interval", hours=1, id="scores", coalesce=True, max_instances=1)
    scheduler.add_job(hourly_scores, "date", id="scores-boot")
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)
    await queue.drain(timeout=10)
    await db.close_pool()


def create_app(with_lifespan: bool = True) -> FastAPI:
    app = FastAPI(
        title="AXELERA worker",
        lifespan=lifespan if with_lifespan else None,
        docs_url=None, redoc_url=None, openapi_url=None,
    )
    errors.install(app, log)

    @app.middleware("http")
    async def access_log(request: Request, call_next):
        t0 = time.perf_counter()
        response = await call_next(request)
        if request.url.path != "/health":
            log.info("request", extra={
                "route": request.url.path,
                "status": response.status_code,
                "ms": round((time.perf_counter() - t0) * 1000),
                "user_id": getattr(request.state, "user_id", None),
            })
        return response

    @app.get("/health", response_model=Health)
    async def health():
        ok = await db.ping()
        return JSONResponse(Health(ok=ok, db=ok).model_dump(), status_code=200 if ok else 503)

    for r in (search.router, stores.router, suppliers.router, products.router, scores.router, index_jobs.router):
        app.include_router(r)
    # Still to come: ad_kit (step 4, needs an LLM key).
    return app


app = create_app()
