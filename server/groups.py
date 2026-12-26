"""A group's totals page, for the person who leads the group.

A trainer's class opens ``qirat.tn/g/<name>``. Each browser reports a few steps
once (``GROUP_STEPS`` in ``server/stats.py``) as daily totals, like every other
counter: no name, no device id, no result.

The trainer gets a second, private link, ``qirat.tn/#group-<name>-<key>``. The
app takes the key out of the address as soon as it reads it and sends it here in
a POST body, so it reaches no access log and no page-view counter. Only the
SHA-256 of each key is kept here (this repository is public); the keys are in
the owner's ``.env``. A key opens one group's totals and nothing else.
"""

from __future__ import annotations

import asyncio
import hashlib
import hmac

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from . import stats
from .cache import TTLCache
from .ratelimit import RateLimiter
from .schemas import GroupRead

KEY_SHA256 = {
    "olive": "095cba5dfaa1024415cf94ca40f30e1a4e181744b3244d5b8433ec1d939b0600",
    "jasmin": "82617e5f1790451c84a4a82d95c48adf44ac7c40ed4ef4360421b7356843f94f",
    "corail": "396e2f4935cd17f6eb00cdf8241b44cf73f327d421e44e1cb11c39aa4bcbd653",
    "dune": "6e0019225f064ad81c26cb0054960374f251c9d2d5e17737d24137c0fce0041b",
    "cactus": "9806b72b000f1ae6d3ee4df7dd6d4f61a9b9bbc05de83356957e5d5450387c06",
    "demo": "a5163b50043d2a72ddd13109cb8acd682146a65dbaa194c14f4494b9c86a8530",
}

_NO_STORE = {"Cache-Control": "no-store"}
_limiter = RateLimiter(max_requests=30, window_seconds=60)
# a whole class can finish in the same minute: the page may be refreshed, the store is not read each time
_cache = TTLCache(default_ttl=15.0)

router = APIRouter(prefix="/api/group")


def _client_ip(request: Request) -> str:
    """Same rule as ``server.main._client_ip``: the proxy header first."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _opens(code: str, key: str) -> bool:
    digest = hashlib.sha256(key.encode("utf-8")).hexdigest()
    return hmac.compare_digest(digest, KEY_SHA256.get(code, "")) if code in KEY_SHA256 else False


def _refuse(status: int, code: str) -> JSONResponse:
    return JSONResponse({"ok": False, "code": code}, status_code=status, headers=_NO_STORE)


@router.post("/totals")
async def totals(req: GroupRead, request: Request) -> JSONResponse:
    if not _limiter.allow(_client_ip(request)):
        return _refuse(429, "slow_down")
    if not _opens(req.group, req.key):
        return _refuse(404, "unknown")
    steps = _cache.get(req.group)
    if steps is None:
        steps = await asyncio.to_thread(stats.group_totals, req.group)
        if steps is None:
            return _refuse(503, "unavailable")
        _cache.set(req.group, steps)
    return JSONResponse({"ok": True, "group": req.group, "steps": steps}, headers=_NO_STORE)
