"""Transcript segment management service."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import DomainValidationError, NotFoundError
from app.models import TranscriptSegment
from app.schemas.transcript import (
    TranscriptListResponse,
    TranscriptSegmentCreate,
    TranscriptSegmentResponse,
    TranscriptSegmentUpdate,
)
from app.services.helpers import get_meeting_or_404, validate_participant_in_meeting


def _serialize_segment(seg: TranscriptSegment) -> TranscriptSegmentResponse:
    return TranscriptSegmentResponse(
        id=seg.id,
        meeting_id=seg.meeting_id,
        participant_id=seg.participant_id,
        speaker_name=seg.participant.name if seg.participant else "Speaker",
        speaker_avatar_color=seg.participant.avatar_color if seg.participant else None,
        speaker_role=seg.participant.role if seg.participant else None,
        start_ms=seg.start_ms,
        end_ms=seg.end_ms,
        sequence_number=seg.sequence_number,
        text=seg.text,
    )


def _validate_segment_bounds(start_ms: int, end_ms: int, duration_ms: int) -> None:
    if start_ms < 0 or end_ms <= start_ms:
        raise DomainValidationError(
            "Segment must satisfy 0 <= start_ms < end_ms.",
            code="INVALID_SEGMENT_RANGE",
        )
    if duration_ms > 0 and end_ms > duration_ms:
        raise DomainValidationError(
            f"Segment end_ms ({end_ms}) exceeds meeting duration_ms ({duration_ms}).",
            code="SEGMENT_EXCEEDS_DURATION",
        )


def list_transcript(db: Session, meeting_id: int) -> TranscriptListResponse:
    get_meeting_or_404(db, meeting_id)
    segments = db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id == meeting_id)
        .options(selectinload(TranscriptSegment.participant))
        .order_by(TranscriptSegment.sequence_number.asc())
    ).all()
    return TranscriptListResponse(
        meeting_id=meeting_id,
        segments=[_serialize_segment(s) for s in segments],
        total=len(segments),
    )


def create_segment(
    db: Session, meeting_id: int, payload: TranscriptSegmentCreate
) -> TranscriptSegmentResponse:
    meeting = get_meeting_or_404(db, meeting_id)
    participant = validate_participant_in_meeting(db, meeting_id, payload.participant_id)
    _validate_segment_bounds(payload.start_ms, payload.end_ms, meeting.duration_ms)

    seq = payload.sequence_number
    if seq is None:
        max_seq = (
            db.scalar(
                select(func.max(TranscriptSegment.sequence_number)).where(
                    TranscriptSegment.meeting_id == meeting_id
                )
            )
            or 0
        )
        seq = max_seq + 1

    segment = TranscriptSegment(
        meeting_id=meeting_id,
        participant_id=participant.id,
        start_ms=payload.start_ms,
        end_ms=payload.end_ms,
        sequence_number=seq,
        text=payload.text.strip(),
    )
    db.add(segment)
    db.commit()
    db.refresh(segment)
    segment.participant = participant
    return _serialize_segment(segment)


def update_segment(
    db: Session,
    meeting_id: int,
    segment_id: int,
    payload: TranscriptSegmentUpdate,
) -> TranscriptSegmentResponse:
    meeting = get_meeting_or_404(db, meeting_id)
    segment = db.scalar(
        select(TranscriptSegment)
        .where(
            TranscriptSegment.id == segment_id,
            TranscriptSegment.meeting_id == meeting_id,
        )
        .options(selectinload(TranscriptSegment.participant))
    )
    if segment is None:
        raise NotFoundError(
            f"Transcript segment {segment_id} not found in meeting {meeting_id}.",
            code="SEGMENT_NOT_FOUND",
        )

    if payload.participant_id is not None:
        participant = validate_participant_in_meeting(db, meeting_id, payload.participant_id)
        segment.participant_id = participant.id
        segment.participant = participant

    new_start = payload.start_ms if payload.start_ms is not None else segment.start_ms
    new_end = payload.end_ms if payload.end_ms is not None else segment.end_ms
    _validate_segment_bounds(new_start, new_end, meeting.duration_ms)
    segment.start_ms = new_start
    segment.end_ms = new_end

    if payload.text is not None:
        cleaned = payload.text.strip()
        if not cleaned:
            raise DomainValidationError("Transcript text cannot be empty.", code="EMPTY_SEGMENT_TEXT")
        segment.text = cleaned

    db.commit()
    db.refresh(segment)
    return _serialize_segment(segment)


def delete_segment(db: Session, meeting_id: int, segment_id: int) -> None:
    get_meeting_or_404(db, meeting_id)
    segment = db.scalar(
        select(TranscriptSegment).where(
            TranscriptSegment.id == segment_id,
            TranscriptSegment.meeting_id == meeting_id,
        )
    )
    if segment is None:
        raise NotFoundError(
            f"Transcript segment {segment_id} not found in meeting {meeting_id}.",
            code="SEGMENT_NOT_FOUND",
        )
    db.delete(segment)
    db.commit()
