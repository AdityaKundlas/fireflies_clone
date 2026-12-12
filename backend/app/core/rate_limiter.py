"""Lightweight thread-safe in-memory rate and concurrency limiters.

Designed for single-instance deployment without Redis. State resets on process
restart and is not shared across multiple worker processes.
"""

from collections import OrderedDict, deque
from collections.abc import Iterator
from contextlib import contextmanager
import threading
import time

from app.core.exceptions import RateLimitError


class SlidingWindowRateLimiter:
    """Bounded-memory sliding-window rate limiter (per-client + global)."""

    def __init__(self, *, window_seconds: float = 60.0, max_clients: int = 2000) -> None:
        self._window_seconds = window_seconds
        self._max_clients = max_clients
        self._lock = threading.Lock()
        self._global_hits: deque[float] = deque()
        self._client_hits: OrderedDict[str, deque[float]] = OrderedDict()

    def _prune_deque(self, dq: deque[float], cutoff: float) -> None:
        while dq and dq[0] <= cutoff:
            dq.popleft()

    def check_and_record(
        self,
        client_key: str,
        *,
        per_client_limit: int,
        global_limit: int,
        now: float | None = None,
    ) -> None:
        ts = now if now is not None else time.monotonic()
        cutoff = ts - self._window_seconds

        with self._lock:
            self._prune_deque(self._global_hits, cutoff)
            if len(self._global_hits) >= global_limit:
                raise RateLimitError(
                    "AskFred is receiving high traffic right now. Please try again in a minute.",
                    code="GLOBAL_RATE_LIMIT_EXCEEDED",
                )

            bucket = self._client_hits.get(client_key)
            if bucket is None:
                # Prune expired clients first before inserting to keep memory bounded
                stale_keys = [
                    k
                    for k, dq in self._client_hits.items()
                    if not dq or dq[-1] <= cutoff
                ]
                for k in stale_keys:
                    del self._client_hits[k]
                while len(self._client_hits) >= self._max_clients:
                    self._client_hits.popitem(last=False)
                bucket = deque()
                self._client_hits[client_key] = bucket
            else:
                self._prune_deque(bucket, cutoff)
                self._client_hits.move_to_end(client_key)

            if len(bucket) >= per_client_limit:
                raise RateLimitError(
                    "Too many AskFred questions sent in a short time. Please wait a moment and try again.",
                    code="CLIENT_RATE_LIMIT_EXCEEDED",
                )

            bucket.append(ts)
            self._global_hits.append(ts)

    def reset(self) -> None:
        with self._lock:
            self._global_hits.clear()
            self._client_hits.clear()


class ProviderConcurrencyLimiter:
    """Bounded concurrency gate for upstream LLM calls."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._active = 0

    @contextmanager
    def slot(self, max_concurrent: int) -> Iterator[None]:
        limit = max(1, max_concurrent)
        with self._lock:
            if self._active >= limit:
                raise RateLimitError(
                    "AskFred AI is handling the maximum number of concurrent requests. Please retry shortly.",
                    code="CONCURRENCY_LIMIT_EXCEEDED",
                )
            self._active += 1
        try:
            yield
        finally:
            with self._lock:
                self._active = max(0, self._active - 1)

    def reset(self) -> None:
        with self._lock:
            self._active = 0


ask_rate_limiter = SlidingWindowRateLimiter(window_seconds=60.0, max_clients=2000)
provider_concurrency_limiter = ProviderConcurrencyLimiter()
