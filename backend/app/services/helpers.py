"""Shared service validation helpers."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import DomainValidationError, NotFoundError
from app.models import Meeting, Participant, TranscriptSegment

AVATAR_PALETTE = (
    "#6B4EFF",
    "#0EA5E9",
    "#10B981",
    "#F59E0B",
    "#EC4899",
    "#8B5CF6",
    "#14B8A6",
    "#EF4444",
)


def pick_avatar_color(index: int) -> str:
    return AVATAR_PALETTE[index % len(AVATAR_PALETTE)]


def to_utc_naive(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt
    return dt.astimezone(timezone.utc).replace(tzinfo=None)


def get_meeting_or_404(db: Session, meeting_id: int) -> Meeting:
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise NotFoundError(f"Meeting {meeting_id} not found.", code="MEETING_NOT_FOUND")
    return meeting


def validate_participant_in_meeting(
    db: Session, meeting_id: int, participant_id: int
) -> Participant:
    participant = db.scalar(
        select(Participant).where(
            Participant.id == participant_id,
            Participant.meeting_id == meeting_id,
        )
    )
    if participant is None:
        raise DomainValidationError(
            f"Participant {participant_id} does not belong to meeting {meeting_id}.",
            code="CROSS_MEETING_PARTICIPANT",
        )
    return participant


def validate_segment_in_meeting(
    db: Session, meeting_id: int, segment_id: int
) -> TranscriptSegment:
    segment = db.scalar(
        select(TranscriptSegment).where(
            TranscriptSegment.id == segment_id,
            TranscriptSegment.meeting_id == meeting_id,
        )
    )
    if segment is None:
        raise DomainValidationError(
            f"Transcript segment {segment_id} does not belong to meeting {meeting_id}.",
            code="CROSS_MEETING_SEGMENT",
        )
    return segment
