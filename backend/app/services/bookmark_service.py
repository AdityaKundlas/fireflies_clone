"""Bookmark management service."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Bookmark, TranscriptSegment
from app.schemas.bookmark import BookmarkCreate, BookmarkResponse
from app.services.helpers import get_meeting_or_404, validate_segment_in_meeting
from app.services.meeting_service import serialize_bookmark


def _load_bookmark_or_404(db: Session, bookmark_id: int) -> Bookmark:
    bookmark = db.scalar(
        select(Bookmark)
        .where(Bookmark.id == bookmark_id)
        .options(
            selectinload(Bookmark.segment).selectinload(TranscriptSegment.participant)
        )
    )
    if bookmark is None:
        raise NotFoundError(
            f"Bookmark {bookmark_id} not found.",
            code="BOOKMARK_NOT_FOUND",
        )
    return bookmark


def list_bookmarks(db: Session, meeting_id: int) -> list[BookmarkResponse]:
    get_meeting_or_404(db, meeting_id)
    bookmarks = db.scalars(
        select(Bookmark)
        .where(Bookmark.meeting_id == meeting_id)
        .options(
            selectinload(Bookmark.segment).selectinload(TranscriptSegment.participant)
        )
        .order_by(Bookmark.created_at.asc(), Bookmark.id.asc())
    ).all()
    return [serialize_bookmark(b) for b in bookmarks]


def create_bookmark(
    db: Session, meeting_id: int, payload: BookmarkCreate
) -> BookmarkResponse:
    get_meeting_or_404(db, meeting_id)
    validate_segment_in_meeting(db, meeting_id, payload.segment_id)

    existing = db.scalar(
        select(Bookmark).where(
            Bookmark.meeting_id == meeting_id,
            Bookmark.segment_id == payload.segment_id,
        )
    )
    if existing is not None:
        raise ConflictError(
            "This transcript segment is already bookmarked.",
            code="DUPLICATE_BOOKMARK",
        )

    bookmark = Bookmark(
        meeting_id=meeting_id,
        segment_id=payload.segment_id,
        note=payload.note.strip() if payload.note else None,
    )
    db.add(bookmark)
    db.commit()
    return serialize_bookmark(_load_bookmark_or_404(db, bookmark.id))


def delete_bookmark(db: Session, bookmark_id: int) -> None:
    bookmark = _load_bookmark_or_404(db, bookmark_id)
    db.delete(bookmark)
    db.commit()
