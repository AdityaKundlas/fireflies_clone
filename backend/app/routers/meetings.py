"""Meetings CRUD, filtering, and transcript import endpoints."""

from datetime import datetime
import json
from typing import Literal

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import DomainValidationError, PayloadTooLargeError
from app.core.request_limits import read_bounded_body
from app.database import get_db
from app.schemas.meeting import (
    ImportPreviewResponse,
    ImportTextPayload,
    MeetingCreate,
    MeetingDetailResponse,
    MeetingListResponse,
    MeetingUpdate,
)
from app.services import import_service, meeting_service

router = APIRouter(prefix="/meetings", tags=["meetings"])


async def _extract_import_inputs(
    request: Request,
) -> tuple[str, str, str | None, datetime | None, str | None, str | None]:
    content_type = request.headers.get("content-type", "").lower()
    max_bytes = get_settings().MAX_IMPORT_BYTES

    if "multipart/form-data" in content_type:
        # Enforce bounded streaming ceiling for the full multipart envelope before form parsing
        max_multipart_total = max_bytes + 65536
        raw_multipart = await read_bounded_body(request, max_multipart_total)
        request._body = raw_multipart  # Safe bounded cache for Starlette's form() parser
        form = await request.form()
        upload = form.get("file")
        raw_content_field = form.get("content")
        fmt_raw = str(form.get("format") or "").strip().lower()
        title_val = str(form.get("title") or "").strip() or None
        lang_val = str(form.get("language") or "").strip() or None
        date_raw = str(form.get("meeting_date") or "").strip() or None

        parsed_date: datetime | None = None
        if date_raw:
            try:
                parsed_date = datetime.fromisoformat(date_raw.replace("Z", "+00:00"))
            except ValueError as exc:
                raise DomainValidationError(
                    "Invalid meeting_date ISO format.",
                    code="INVALID_DATE",
                ) from exc

        if upload is not None and hasattr(upload, "read"):
            raw_bytes = await upload.read(max_bytes + 1)
            if len(raw_bytes) > max_bytes:
                raise PayloadTooLargeError(
                    f"Uploaded file exceeds maximum allowed size of {max_bytes} bytes.",
                    code="IMPORT_TOO_LARGE",
                )
            try:
                text_content = raw_bytes.decode("utf-8")
            except UnicodeDecodeError as exc:
                raise DomainValidationError(
                    "Uploaded file must be valid UTF-8 text.",
                    code="INVALID_ENCODING",
                ) from exc

            filename = getattr(upload, "filename", "") or ""
            if not fmt_raw:
                if filename.lower().endswith(".json"):
                    fmt_raw = "json"
                elif filename.lower().endswith(".txt"):
                    fmt_raw = "txt"
                else:
                    raise DomainValidationError(
                        "Unsupported file extension. Upload a .txt or .json transcript.",
                        code="UNSUPPORTED_FORMAT",
                    )
            fallback_title: str | None = None
            if filename:
                stem = filename.rsplit(".", 1)[0].replace("-", " ").replace("_", " ").strip()
                fallback_title = stem or None
            return text_content, fmt_raw, title_val, parsed_date, lang_val, fallback_title

        if isinstance(raw_content_field, str) and raw_content_field.strip():
            if len(raw_content_field.encode("utf-8")) > max_bytes:
                raise PayloadTooLargeError(
                    f"Transcript content exceeds maximum allowed size of {max_bytes} bytes.",
                    code="IMPORT_TOO_LARGE",
                )
            return raw_content_field, fmt_raw or "txt", title_val, parsed_date, lang_val, None

        raise DomainValidationError(
            "Provide a transcript file or text content.",
            code="EMPTY_TRANSCRIPT",
        )

    max_json_envelope = max_bytes + max(256, min(16384, max_bytes // 10))
    raw_json = await read_bounded_body(request, max_json_envelope)
    try:
        body = json.loads(raw_json)
    except Exception as exc:
        raise DomainValidationError("Invalid JSON request body.", code="INVALID_JSON") from exc

    try:
        payload = ImportTextPayload.model_validate(body)
    except ValidationError as exc:
        raise DomainValidationError(
            exc.errors()[0].get("msg", "Invalid import payload."),
            code="INVALID_IMPORT_PAYLOAD",
        ) from exc

    if len(payload.content.encode("utf-8")) > max_bytes:
        raise PayloadTooLargeError(
            f"Transcript content exceeds maximum allowed size of {max_bytes} bytes.",
            code="IMPORT_TOO_LARGE",
        )

    return payload.content, payload.format, payload.title, payload.meeting_date, payload.language, None


@router.get("", response_model=MeetingListResponse)
def list_meetings(
    q: str | None = Query(default=None),
    participant: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    source_type: Literal["seeded", "imported", "manual"] | None = Query(default=None),
    sort: Literal["newest", "oldest", "duration_desc", "title_asc"] = Query(default="newest"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> MeetingListResponse:
    return meeting_service.list_meetings(
        db,
        q=q,
        participant=participant,
        date_from=date_from,
        date_to=date_to,
        source_type=source_type,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.post("", response_model=MeetingDetailResponse, status_code=status.HTTP_201_CREATED)
def create_meeting(
    payload: MeetingCreate,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    return meeting_service.create_meeting(db, payload)


@router.post("/import/preview", response_model=ImportPreviewResponse)
async def preview_import(request: Request) -> ImportPreviewResponse:
    content, fmt, title, _meeting_date, language, fallback_title = await _extract_import_inputs(
        request
    )
    return import_service.preview_import(
        content=content,
        fmt=fmt,
        title=title,
        language=language,
        fallback_title=fallback_title,
    )


@router.post(
    "/import",
    response_model=MeetingDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def import_meeting(
    request: Request,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    content, fmt, title, meeting_date, language, fallback_title = await _extract_import_inputs(
        request
    )
    return import_service.import_meeting(
        db,
        content=content,
        fmt=fmt,
        title=title,
        meeting_date=meeting_date,
        language=language,
        fallback_title=fallback_title,
    )


@router.get("/{meeting_id}", response_model=MeetingDetailResponse)
def get_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    return meeting_service.get_meeting_detail(db, meeting_id)


@router.patch("/{meeting_id}", response_model=MeetingDetailResponse)
def update_meeting(
    meeting_id: int,
    payload: MeetingUpdate,
    db: Session = Depends(get_db),
) -> MeetingDetailResponse:
    return meeting_service.update_meeting(db, meeting_id, payload)


@router.delete("/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> None:
    meeting_service.delete_meeting(db, meeting_id)
