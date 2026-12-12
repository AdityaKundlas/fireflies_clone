"""Chapter management service."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import DomainValidationError, NotFoundError
from app.models import Chapter
from app.schemas.chapter import ChapterCreate, ChapterResponse, ChapterUpdate
from app.services.helpers import get_meeting_or_404


def _validate_chapter_bounds(start_ms: int, end_ms: int, duration_ms: int) -> None:
    if start_ms < 0 or end_ms <= start_ms:
        raise DomainValidationError(
            "Chapter must satisfy 0 <= start_ms < end_ms.",
            code="INVALID_CHAPTER_RANGE",
        )
    if duration_ms > 0 and end_ms > duration_ms:
        raise DomainValidationError(
            f"Chapter end_ms ({end_ms}) exceeds meeting duration_ms ({duration_ms}).",
            code="CHAPTER_EXCEEDS_DURATION",
        )


def list_chapters(db: Session, meeting_id: int) -> list[ChapterResponse]:
    get_meeting_or_404(db, meeting_id)
    chapters = db.scalars(
        select(Chapter)
        .where(Chapter.meeting_id == meeting_id)
        .order_by(Chapter.start_ms.asc())
    ).all()
    return [ChapterResponse.model_validate(c) for c in chapters]


def create_chapter(
    db: Session, meeting_id: int, payload: ChapterCreate
) -> ChapterResponse:
    meeting = get_meeting_or_404(db, meeting_id)
    _validate_chapter_bounds(payload.start_ms, payload.end_ms, meeting.duration_ms)

    chapter = Chapter(
        meeting_id=meeting_id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        start_ms=payload.start_ms,
        end_ms=payload.end_ms,
    )
    db.add(chapter)
    db.commit()
    db.refresh(chapter)
    return ChapterResponse.model_validate(chapter)


def update_chapter(
    db: Session, meeting_id: int, chapter_id: int, payload: ChapterUpdate
) -> ChapterResponse:
    meeting = get_meeting_or_404(db, meeting_id)
    chapter = db.scalar(
        select(Chapter).where(Chapter.id == chapter_id, Chapter.meeting_id == meeting_id)
    )
    if chapter is None:
        raise NotFoundError(
            f"Chapter {chapter_id} not found in meeting {meeting_id}.",
            code="CHAPTER_NOT_FOUND",
        )

    new_start = payload.start_ms if payload.start_ms is not None else chapter.start_ms
    new_end = payload.end_ms if payload.end_ms is not None else chapter.end_ms
    _validate_chapter_bounds(new_start, new_end, meeting.duration_ms)

    chapter.start_ms = new_start
    chapter.end_ms = new_end
    if payload.title is not None:
        chapter.title = payload.title.strip()
    if "description" in payload.model_fields_set:
        chapter.description = payload.description.strip() if payload.description else None

    db.commit()
    db.refresh(chapter)
    return ChapterResponse.model_validate(chapter)


def delete_chapter(db: Session, meeting_id: int, chapter_id: int) -> None:
    get_meeting_or_404(db, meeting_id)
    chapter = db.scalar(
        select(Chapter).where(Chapter.id == chapter_id, Chapter.meeting_id == meeting_id)
    )
    if chapter is None:
        raise NotFoundError(
            f"Chapter {chapter_id} not found in meeting {meeting_id}.",
            code="CHAPTER_NOT_FOUND",
        )
    db.delete(chapter)
    db.commit()
