"""The one error format: {"error": "<code>", "message": "<plain words>"}."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

MESSAGES = {
    400: ("invalid_body", "That request was not valid."),
    401: ("unauthenticated", "Your session has expired. Please sign in again."),
    402: ("budget_reached", "Monthly limit reached."),
    404: ("not_found", "Not found, or not yours."),
    429: ("rate_limited", "Too many requests. Please wait a moment and try again."),
    502: ("provider_failed", "The provider did not answer. Please try again."),
}


class ApiError(Exception):
    def __init__(self, status: int, code: str | None = None, message: str | None = None):
        default_code, default_msg = MESSAGES.get(status, ("error", "Something went wrong."))
        self.status, self.code, self.message = status, code or default_code, message or default_msg


def body(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": code, "message": message}, status_code=status)


def install(app: FastAPI, log) -> None:
    @app.exception_handler(ApiError)
    async def _api(_: Request, e: ApiError):
        return body(e.status, e.code, e.message)

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, e: RequestValidationError):
        first = e.errors()[0] if e.errors() else {}
        where = ".".join(str(p) for p in first.get("loc", [])[1:])
        msg = f"{where}: {first.get('msg')}" if where else MESSAGES[400][1]
        return body(400, "invalid_body", msg)

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, e: StarletteHTTPException):
        code, msg = MESSAGES.get(e.status_code, ("error", "Something went wrong."))
        if e.status_code == 405:
            code, msg = "method_not_allowed", "Method not allowed."
        return body(e.status_code, code, msg)

    @app.exception_handler(Exception)
    async def _crash(request: Request, e: Exception):
        # Never send stack traces or provider text to the client.
        log.error("unhandled", extra={"route": request.url.path, "err": type(e).__name__})
        return body(500, "internal_error", "Something went wrong. Please try again.")
