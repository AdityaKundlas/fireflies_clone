"""Meeting summary retrieval, editing, and extractive generation service."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Summary, TranscriptSegment
from app.schemas.summary import SourceLinkedPoint, SummaryResponse, SummaryUpdate
from app.services.helpers import get_meeting_or_404, validate_segment_in_meeting
from app.utils.extractive_summary import build_extractive_summary


def _validate_points(
    db: Session, meeting_id: int, points: list[SourceLinkedPoint]
) -> list[dict]:
    serialized: list[dict] = []
    for point in points:
        timestamp_ms = point.timestamp_ms
        if point.source_segment_id is not None:
            seg = validate_segment_in_meeting(db, meeting_id, point.source_segment_id)
            if timestamp_ms is None:
                timestamp_ms = seg.start_ms
        serialized.append(
            {
                "text": point.text.strip(),
                "source_segment_id": point.source_segment_id,
                "timestamp_ms": timestamp_ms,
            }
        )
    return serialized


def get_summary(db: Session, meeting_id: int) -> SummaryResponse:
    get_meeting_or_404(db, meeting_id)
    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting_id))
    if summary is None:
        raise NotFoundError(
            f"Summary not found for meeting {meeting_id}.",
            code="SUMMARY_NOT_FOUND",
        )
    return SummaryResponse.model_validate(summary)


def update_summary(
    db: Session, meeting_id: int, payload: SummaryUpdate
) -> SummaryResponse:
    get_meeting_or_404(db, meeting_id)
    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting_id))
    if summary is None:
        summary = Summary(
            meeting_id=meeting_id,
            overview="",
            key_points=[],
            decisions=[],
            generation_method="manual",
        )
        db.add(summary)

    if payload.overview is not None:
        summary.overview = payload.overview.strip()
    if payload.key_points is not None:
        summary.key_points = _validate_points(db, meeting_id, payload.key_points)
    if payload.decisions is not None:
        summary.decisions = _validate_points(db, meeting_id, payload.decisions)

    summary.generation_method = "manual"
    db.commit()
    db.refresh(summary)
    return SummaryResponse.model_validate(summary)


def generate_summary(
    db: Session, meeting_id: int, *, force: bool = False
) -> SummaryResponse:
    meeting = get_meeting_or_404(db, meeting_id)
    summary = db.scalar(select(Summary).where(Summary.meeting_id == meeting_id))

    if summary is not None and summary.generation_method == "manual" and not force:
        raise ConflictError(
            "This summary contains manual edits. Confirm overwrite with force=true to regenerate.",
            code="MANUAL_SUMMARY_PROTECTED",
        )

    segments = db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id == meeting_id)
        .options(selectinload(TranscriptSegment.participant))
        .order_by(TranscriptSegment.sequence_number.asc())
    ).all()

    overview, key_points, decisions = build_extractive_summary(segments, meeting.title)

    if summary is None:
        summary = Summary(
            meeting_id=meeting_id,
            overview=overview,
            key_points=key_points,
            decisions=decisions,
            generation_method="mock",
        )
        db.add(summary)
    else:
        summary.overview = overview
        summary.key_points = key_points
        summary.decisions = decisions
        summary.generation_method = "mock"

    db.commit()
    db.refresh(summary)
    return SummaryResponse.model_validate(summary)
