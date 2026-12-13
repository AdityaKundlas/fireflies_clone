"""Atomic transcript import and preview service."""

from datetime import datetime

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import Meeting, Participant, Summary, TranscriptSegment
from app.models.meeting import utcnow
from app.schemas.meeting import ImportPreviewResponse, MeetingDetailResponse, ParsedSegmentPreview
from app.services.helpers import pick_avatar_color, to_utc_naive
from app.services.meeting_service import get_meeting_detail
from app.utils.extractive_summary import build_extractive_summary
from app.utils.transcript_parser import ParsedTranscript, parse_transcript_content


def preview_import(
    *,
    content: str,
    fmt: str,
    title: str | None = None,
    language: str | None = None,
    fallback_title: str | None = None,
) -> ImportPreviewResponse:
    """Parse and validate transcript without persisting any rows."""
    settings = get_settings()
    parsed = parse_transcript_content(content, fmt, settings.MAX_IMPORT_BYTES)
    resolved_title = (title or parsed.title or fallback_title or "Imported Meeting").strip()
    resolved_lang = (language or parsed.language or "English (Global)").strip()

    return ImportPreviewResponse(
        title=resolved_title,
        language=resolved_lang,
        duration_ms=parsed.duration_ms,
        estimated_timestamps=parsed.estimated_timestamps,
        participants=parsed.participants,
        segments=[
            ParsedSegmentPreview(
                speaker=seg.speaker,
                start_ms=seg.start_ms,
                end_ms=seg.end_ms,
                text=seg.text,
            )
            for seg in parsed.segments
        ],
    )


def import_meeting(
    db: Session,
    *,
    content: str,
    fmt: str,
    title: str | None = None,
    meeting_date: datetime | None = None,
    language: str | None = None,
    fallback_title: str | None = None,
) -> MeetingDetailResponse:
    """Atomically import a parsed transcript into meeting, participants, segments, and summary."""
    settings = get_settings()
    parsed: ParsedTranscript = parse_transcript_content(content, fmt, settings.MAX_IMPORT_BYTES)

    resolved_title = (title or parsed.title or fallback_title or "Imported Meeting").strip()
    resolved_lang = (language or parsed.language or "English (Global)").strip()
    resolved_date = to_utc_naive(meeting_date) if meeting_date else utcnow()

    try:
        meeting = Meeting(
            title=resolved_title,
            meeting_date=resolved_date,
            duration_ms=parsed.duration_ms,
            media_url=None,
            source_type="imported",
            language=resolved_lang,
        )
        db.add(meeting)
        db.flush()

        participant_map: dict[str, Participant] = {}
        for idx, speaker_name in enumerate(parsed.participants):
            participant = Participant(
                meeting_id=meeting.id,
                name=speaker_name,
                avatar_color=pick_avatar_color(idx),
            )
            db.add(participant)
            participant_map[speaker_name] = participant
        db.flush()

        created_segments: list[TranscriptSegment] = []
        for seq, seg in enumerate(parsed.segments, start=1):
            participant = participant_map[seg.speaker]
            segment = TranscriptSegment(
                meeting_id=meeting.id,
                participant_id=participant.id,
                start_ms=seg.start_ms,
                end_ms=seg.end_ms,
                sequence_number=seq,
                text=seg.text,
            )
            segment.participant = participant
            db.add(segment)
            created_segments.append(segment)
        db.flush()

        overview, key_points, decisions = build_extractive_summary(
            created_segments, resolved_title
        )
        summary = Summary(
            meeting_id=meeting.id,
            overview=overview,
            key_points=key_points,
            decisions=decisions,
            generation_method="mock",
        )
        db.add(summary)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return get_meeting_detail(db, meeting.id)
