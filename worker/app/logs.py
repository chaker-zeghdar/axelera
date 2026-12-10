"""JSON logs: user_id, route, status, ms, cost. Never tokens, keys or photos."""
import json
import logging
import sys

FIELDS = ("user_id", "route", "status", "ms", "cost_usd", "err", "job")


class JsonFormatter(logging.Formatter):
    def format(self, r: logging.LogRecord) -> str:
        out = {"level": r.levelname.lower(), "msg": r.getMessage()}
        out.update({k: getattr(r, k) for k in FIELDS if hasattr(r, k)})
        return json.dumps(out, ensure_ascii=False)


def setup() -> logging.Logger:
    log = logging.getLogger("worker")
    if not log.handlers:
        h = logging.StreamHandler(sys.stdout)
        h.setFormatter(JsonFormatter())
        log.addHandler(h)
        log.setLevel(logging.INFO)
        log.propagate = False
    return log
