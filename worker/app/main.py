"""AXELERA worker: FastAPI app, routers, /health, error handlers."""
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from . import db, errors, logs
from .jobs import queue, search_job
from .models import Health
from .routes import search, stores, suppliers

log = logs.setup()


@asynccontextmanager
async def lifespan(_: FastAPI):
    await db.open_pool()
    try:
        n = await search_job.reset_stuck()
        if n:
            log.info("reset stuck searches", extra={"job": f"reset:{n}"})
    except Exception:
        log.error("could not reset stuck searches (database down?)")
    yield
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

    for r in (search.router, stores.router, suppliers.router):
        app.include_router(r)
    # Still to come: products, ad_kit, scores, index_jobs (steps 4–6).
    return app


app = create_app()
