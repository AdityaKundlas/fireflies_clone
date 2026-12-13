"""Bounded request-body streaming reader to prevent oversized payload buffering."""

from contextlib import aclosing

from fastapi import Request

from app.core.exceptions import PayloadTooLargeError


async def read_bounded_body(request: Request, max_bytes: int) -> bytes:
    """Read request body up to `max_bytes`, rejecting oversized payloads with HTTP 413.

    Checks `Content-Length` as an optional fast path, then strictly enforces the
    cumulative byte ceiling chunk-by-chunk across `request.stream()` so spoofed or
    chunked requests cannot exhaust memory before validation.
    """
    raw_len = request.headers.get("content-length")
    if raw_len is not None:
        try:
            if int(raw_len) > max_bytes:
                raise PayloadTooLargeError(
                    f"Request payload exceeds maximum allowed size of {max_bytes} bytes.",
                    code="PAYLOAD_TOO_LARGE",
                )
        except ValueError:
            # Non-numeric Content-Length falls through to streaming byte enforcement
            pass

    chunks: list[bytes] = []
    total = 0
    async with aclosing(request.stream()) as stream:
        async for chunk in stream:
            if not chunk:
                continue
            total += len(chunk)
            if total > max_bytes:
                raise PayloadTooLargeError(
                    f"Request payload exceeds maximum allowed size of {max_bytes} bytes.",
                    code="PAYLOAD_TOO_LARGE",
                )
            chunks.append(chunk)
    return b"".join(chunks)
