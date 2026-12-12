"""Lightweight OpenAI-compatible HTTP client for AskFred."""

from dataclasses import dataclass
import json
import re
from typing import Literal

import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.ask import LLMAskPayload

LLMErrorKind = Literal[
    "missing_key",
    "auth",
    "rate_limit",
    "timeout",
    "upstream",
    "malformed",
]

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


class LLMClientError(Exception):
    """Sanitized provider failure that never exposes credentials or stack traces."""

    def __init__(self, kind: LLMErrorKind, user_message: str) -> None:
        super().__init__(user_message)
        self.kind = kind
        self.user_message = user_message


@dataclass(frozen=True)
class LLMCompletionResult:
    payload: LLMAskPayload
    model: str


def _parse_structured_content(raw_text: str) -> LLMAskPayload:
    cleaned = _CODE_FENCE_RE.sub("", raw_text.strip()).strip()
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise LLMClientError(
            "malformed",
            "AI provider returned malformed JSON; answered using transcript search fallback.",
        ) from exc

    if not isinstance(parsed, dict):
        raise LLMClientError(
            "malformed",
            "AI provider returned an unexpected payload shape; answered using transcript search fallback.",
        )

    try:
        return LLMAskPayload.model_validate(parsed)
    except ValidationError as exc:
        raise LLMClientError(
            "malformed",
            "AI provider response missed required fields; answered using transcript search fallback.",
        ) from exc


def call_chat_completion(
    messages: list[dict[str, str]],
    settings: Settings,
) -> LLMCompletionResult:
    """Invoke the configured OpenAI-compatible Chat Completions endpoint."""
    if not settings.has_llm_api_key:
        raise LLMClientError(
            "missing_key",
            "No LLM API key configured on the backend; answered using transcript search fallback.",
        )

    base_url = settings.LLM_BASE_URL.rstrip("/")
    endpoint = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY.strip()}",
        "Content-Type": "application/json",
    }
    request_body = {
        "model": settings.LLM_MODEL.strip() or "gemini-3.5-flash-lite",
        "temperature": 0.1,
        "max_tokens": settings.LLM_MAX_OUTPUT_TOKENS,
        "response_format": {"type": "json_object"},
        "messages": messages,
    }

    try:
        with httpx.Client(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
            response = client.post(endpoint, headers=headers, json=request_body)
    except httpx.TimeoutException as exc:
        raise LLMClientError(
            "timeout",
            "AI provider timed out; answered using transcript search fallback.",
        ) from exc
    except httpx.HTTPError as exc:
        raise LLMClientError(
            "upstream",
            "AI provider is unreachable right now; answered using transcript search fallback.",
        ) from exc

    if response.status_code in (401, 403):
        raise LLMClientError(
            "auth",
            "AI provider rejected backend credentials; answered using transcript search fallback.",
        )
    if response.status_code == 429:
        raise LLMClientError(
            "rate_limit",
            "AI provider free-tier quota is temporarily exhausted; answered using transcript search fallback.",
        )
    if not response.is_success:
        raise LLMClientError(
            "upstream",
            "AI provider encountered an error; answered using transcript search fallback.",
        )

    try:
        data = response.json()
        content = data["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise LLMClientError(
            "malformed",
            "AI provider returned an unreadable response; answered using transcript search fallback.",
        ) from exc

    if not isinstance(content, str) or not content.strip():
        raise LLMClientError(
            "malformed",
            "AI provider returned empty content; answered using transcript search fallback.",
        )

    payload = _parse_structured_content(content)
    model_used = str(data.get("model") or request_body["model"])
    return LLMCompletionResult(payload=payload, model=model_used)
