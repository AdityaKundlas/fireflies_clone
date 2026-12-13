"""AskFred grounded meeting Q&A endpoint."""

from fastapi import APIRouter, Depends, Request
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError as PydanticValidationError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.rate_limiter import ask_rate_limiter
from app.core.request_limits import read_bounded_body
from app.database import get_db
from app.schemas.ask import AskRequest, AskResponse
from app.services import ask_service

router = APIRouter(prefix="/meetings/{meeting_id}/ask", tags=["askfred"])
workspace_router = APIRouter(prefix="/ask", tags=["askfred"])


def _extract_client_ip(request: Request, trust_proxy: bool) -> str:
    if trust_proxy:
        forwarded_for = request.headers.get("x-forwarded-for")
        if forwarded_for:
            first_hop = forwarded_for.split(",", 1)[0].strip()
            if first_hop:
                return first_hop
    return request.client.host if request.client else "unknown"


@router.post("", response_model=AskResponse)
async def ask_meeting(
    meeting_id: int,
    request: Request,
    db: Session = Depends(get_db),
) -> AskResponse:
    """Answer a question grounded in a meeting's transcript and intelligence."""
    settings = get_settings()
    raw_body = await read_bounded_body(request, settings.ASKFRED_MAX_REQUEST_BYTES)

    try:
        payload = AskRequest.model_validate_json(raw_body)
    except PydanticValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc

    client_ip = _extract_client_ip(request, settings.TRUST_PROXY_HEADERS)
    ask_rate_limiter.check_and_record(
        client_ip,
        per_client_limit=settings.ASKFRED_RATE_LIMIT_PER_CLIENT_PER_MINUTE,
        global_limit=settings.ASKFRED_RATE_LIMIT_GLOBAL_PER_MINUTE,
    )

    return ask_service.ask_meeting_question(db, meeting_id, payload, settings=settings)


@workspace_router.post("", response_model=AskResponse)
async def ask_workspace(
    request: Request,
    db: Session = Depends(get_db),
) -> AskResponse:
    """Answer a question grounded across recent workspace meetings."""
    settings = get_settings()
    raw_body = await read_bounded_body(request, settings.ASKFRED_MAX_REQUEST_BYTES)

    try:
        payload = AskRequest.model_validate_json(raw_body)
    except PydanticValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc

    client_ip = _extract_client_ip(request, settings.TRUST_PROXY_HEADERS)
    ask_rate_limiter.check_and_record(
        client_ip,
        per_client_limit=settings.ASKFRED_RATE_LIMIT_PER_CLIENT_PER_MINUTE,
        global_limit=settings.ASKFRED_RATE_LIMIT_GLOBAL_PER_MINUTE,
    )

    return ask_service.ask_workspace_question(db, payload, settings=settings)
