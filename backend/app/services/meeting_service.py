"""Meeting CRUD, filtering, pagination, and serialization service."""

from datetime import datetime
import math

from sqlalchemy import asc, delete, desc, func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import DomainValidationError
from app.models import (
    ActionItem,
    Bookmark,
    Chapter,
    Meeting,
    Participant,
    Summary,
    TranscriptSegment,
)
from app.schemas.action_item import ActionItemResponse
from app.schemas.bookmark import BookmarkResponse
from app.schemas.chapter import ChapterResponse
from app.schemas.meeting import (
    MeetingCreate,
    MeetingDetailResponse,
    MeetingListItem,
    MeetingListResponse,
    MeetingUpdate,
)
from app.schemas.participant import ParticipantResponse
from app.schemas.summary import SummaryResponse
from app.services.helpers import get_meeting_or_404, pick_avatar_color, to_utc_naive


def serialize_action_item(item: ActionItem) -> ActionItemResponse:
    return ActionItemResponse(
        id=item.id,
        meeting_id=item.meeting_id,
        assignee_id=item.assignee_id,
        assignee_name=item.assignee.name if item.assignee else None,
        assignee_avatar_color=item.assignee.avatar_color if item.assignee else None,
        source_segment_id=item.source_segment_id,
        source_start_ms=item.source_segment.start_ms if item.source_segment else None,
        description=item.description,
        status=item.status,  # type: ignore[arg-type]
        due_date=item.due_date,
        completed_at=item.completed_at,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


def serialize_bookmark(bookmark: Bookmark) -> BookmarkResponse:
    seg = bookmark.segment
    return BookmarkResponse(
        id=bookmark.id,
        meeting_id=bookmark.meeting_id,
        segment_id=bookmark.segment_id,
        start_ms=seg.start_ms if seg else None,
        speaker_name=seg.participant.name if seg and seg.participant else None,
        segment_text=seg.text if seg else None,
        note=bookmark.note,
        created_at=bookmark.created_at,
    )


def list_meetings(
    db: Session,
    *,
    q: str | None = None,
    participant: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    source_type: str | None = None,
    sort: str = "newest",
    page: int = 1,
    limit: int = 20,
) -> MeetingListResponse:
    stmt = select(Meeting)

    if q and q.strip():
        stmt = stmt.where(Meeting.title.ilike(f"%{q.strip()}%"))

    if participant and participant.strip():
        participant_subq = (
            select(Participant.meeting_id)
            .where(Participant.name.ilike(f"%{participant.strip()}%"))
        )
        stmt = stmt.where(Meeting.id.in_(participant_subq))

    if date_from is not None:
        stmt = stmt.where(Meeting.meeting_date >= to_utc_naive(date_from))
    if date_to is not None:
        stmt = stmt.where(Meeting.meeting_date <= to_utc_naive(date_to))

    if source_type is not None:
        stmt = stmt.where(Meeting.source_type == source_type)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    if sort == "oldest":
        order_clauses = (asc(Meeting.meeting_date), asc(Meeting.id))
    elif sort == "duration_desc":
        order_clauses = (desc(Meeting.duration_ms), desc(Meeting.id))
    elif sort == "title_asc":
        order_clauses = (asc(Meeting.title), desc(Meeting.id))
    else:
        order_clauses = (desc(Meeting.meeting_date), desc(Meeting.id))

    offset = (page - 1) * limit
    meetings = db.scalars(
        stmt.options(
            selectinload(Meeting.participants),
            selectinload(Meeting.summary),
            selectinload(Meeting.action_items),
        )
        .order_by(*order_clauses)
        .offset(offset)
        .limit(limit)
    ).all()

    items: list[MeetingListItem] = []
    for m in meetings:
        total_actions = len(m.action_items)
        pending_actions = sum(1 for a in m.action_items if a.status == "pending")
        overview = (m.summary.overview if m.summary else "") or ""
        preview = overview[:160] + ("..." if len(overview) > 160 else "")
        items.append(
            MeetingListItem(
                id=m.id,
                title=m.title,
                meeting_date=m.meeting_date,
                duration_ms=m.duration_ms,
                media_url=m.media_url,
                source_type=m.source_type,  # type: ignore[arg-type]
                language=m.language,
                participants=[ParticipantResponse.model_validate(p) for p in m.participants],
                action_items_count=total_actions,
                pending_action_items_count=pending_actions,
                summary_preview=preview,
                created_at=m.created_at,
                updated_at=m.updated_at,
            )
        )

    total_pages = max(1, math.ceil(total / limit)) if total > 0 else 1
    return MeetingListResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


def get_meeting_detail(db: Session, meeting_id: int) -> MeetingDetailResponse:
    meeting = db.scalar(
        select(Meeting)
        .where(Meeting.id == meeting_id)
        .options(
            selectinload(Meeting.participants),
            selectinload(Meeting.summary),
            selectinload(Meeting.chapters),
            selectinload(Meeting.action_items).selectinload(ActionItem.assignee),
            selectinload(Meeting.action_items).selectinload(ActionItem.source_segment),
            selectinload(Meeting.bookmarks)
            .selectinload(Bookmark.segment)
            .selectinload(TranscriptSegment.participant),
        )
    )
    if meeting is None:
        get_meeting_or_404(db, meeting_id)

    assert meeting is not None
    seg_count = (
        db.scalar(
            select(func.count(TranscriptSegment.id)).where(
                TranscriptSegment.meeting_id == meeting_id
            )
        )
        or 0
    )

    return MeetingDetailResponse(
        id=meeting.id,
        title=meeting.title,
        meeting_date=meeting.meeting_date,
        duration_ms=meeting.duration_ms,
        media_url=meeting.media_url,
        source_type=meeting.source_type,  # type: ignore[arg-type]
        language=meeting.language,
        participants=[ParticipantResponse.model_validate(p) for p in meeting.participants],
        summary=SummaryResponse.model_validate(meeting.summary) if meeting.summary else None,
        chapters=[ChapterResponse.model_validate(c) for c in meeting.chapters],
        action_items=[serialize_action_item(a) for a in meeting.action_items],
        bookmarks=[serialize_bookmark(b) for b in meeting.bookmarks],
        segments_count=seg_count,
        created_at=meeting.created_at,
        updated_at=meeting.updated_at,
    )


def create_meeting(db: Session, payload: MeetingCreate) -> MeetingDetailResponse:
    meeting = Meeting(
        title=payload.title.strip(),
        meeting_date=to_utc_naive(payload.meeting_date),
        duration_ms=payload.duration_ms,
        media_url=payload.media_url,
        source_type="manual",
        language=payload.language or "English (Global)",
    )
    db.add(meeting)
    db.flush()

    for idx, p in enumerate(payload.participants):
        db.add(
            Participant(
                meeting_id=meeting.id,
                name=p.name.strip(),
                email=p.email,
                avatar_color=p.avatar_color or pick_avatar_color(idx),
                role=p.role,
            )
        )

    db.add(
        Summary(
            meeting_id=meeting.id,
            overview="",
            key_points=[],
            decisions=[],
            generation_method="manual",
        )
    )
    db.commit()
    return get_meeting_detail(db, meeting.id)


def update_meeting(
    db: Session, meeting_id: int, payload: MeetingUpdate
) -> MeetingDetailResponse:
    meeting = get_meeting_or_404(db, meeting_id)

    if payload.title is not None:
        meeting.title = payload.title.strip()
    if payload.meeting_date is not None:
        meeting.meeting_date = to_utc_naive(payload.meeting_date)
    if payload.language is not None:
        meeting.language = payload.language

    if payload.duration_ms is not None:
        max_seg_end = (
            db.scalar(
                select(func.max(TranscriptSegment.end_ms)).where(
                    TranscriptSegment.meeting_id == meeting_id
                )
            )
            or 0
        )
        max_chap_end = (
            db.scalar(
                select(func.max(Chapter.end_ms)).where(Chapter.meeting_id == meeting_id)
            )
            or 0
        )
        min_required = max(max_seg_end, max_chap_end)
        if payload.duration_ms < min_required:
            raise DomainValidationError(
                f"duration_ms ({payload.duration_ms}) cannot be less than existing segment/chapter end ({min_required}).",
                code="DURATION_BELOW_CONTENT",
            )
        meeting.duration_ms = payload.duration_ms

    if payload.participants is not None:
        existing_participants = {
            p.id: p
            for p in db.scalars(
                select(Participant).where(Participant.meeting_id == meeting_id)
            ).all()
        }
        spoken_ids = set(
            db.scalars(
                select(TranscriptSegment.participant_id)
                .where(TranscriptSegment.meeting_id == meeting_id)
                .distinct()
            ).all()
        )
        incoming_ids: set[int] = set()
        for idx, p_in in enumerate(payload.participants):
            if p_in.id is not None:
                existing = existing_participants.get(p_in.id)
                if existing is None:
                    raise DomainValidationError(
                        f"Participant {p_in.id} does not belong to meeting {meeting_id}.",
                        code="CROSS_MEETING_PARTICIPANT",
                    )
                existing.name = p_in.name.strip()
                existing.email = p_in.email
                existing.role = p_in.role
                if p_in.avatar_color:
                    existing.avatar_color = p_in.avatar_color
                incoming_ids.add(p_in.id)
            else:
                db.add(
                    Participant(
                        meeting_id=meeting_id,
                        name=p_in.name.strip(),
                        email=p_in.email,
                        avatar_color=p_in.avatar_color or pick_avatar_color(len(existing_participants) + idx),
                        role=p_in.role,
                    )
                )

        removed_ids = set(existing_participants.keys()) - incoming_ids
        orphaning_ids = removed_ids & spoken_ids
        if orphaning_ids:
            raise DomainValidationError(
                "Cannot remove participants who have transcript segments in this meeting.",
                code="PARTICIPANT_HAS_SEGMENTS",
            )
        for rem_id in removed_ids:
            db.delete(existing_participants[rem_id])

    db.commit()
    return get_meeting_detail(db, meeting_id)


def delete_meeting(db: Session, meeting_id: int) -> None:
    meeting = get_meeting_or_404(db, meeting_id)
    # Delete child transcript segments explicitly so SQLite AFTER DELETE FTS5 triggers fire reliably.
    db.execute(delete(TranscriptSegment).where(TranscriptSegment.meeting_id == meeting_id))
    db.delete(meeting)
    db.commit()
