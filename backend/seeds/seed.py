"""Idempotent database seed and safe demo-refresh utilities.

- `seed_database(db)` only inserts meetings whose `seed_key` is absent.
- `refresh_seeded_meetings(db, force=False)` safely updates seeded (`seed_key != None`)
  meetings without touching user-created/imported (`seed_key is None`) records,
  and skips user-edited seeded meetings unless `force=True`.
"""

import argparse
from datetime import timedelta

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session, selectinload

from app.database import SessionLocal
from app.models import (
    ActionItem,
    Bookmark,
    Chapter,
    Meeting,
    Participant,
    Summary,
    TranscriptSegment,
)
from app.models.meeting import utcnow
from seeds.data.meetings_seed import SEED_MEETINGS


def _is_seeded_meeting_edited(meeting: Meeting) -> bool:
    """Return True when a seeded meeting appears modified after initial seeding."""
    grace = timedelta(milliseconds=5)
    if meeting.updated_at - meeting.created_at > grace:
        return True
    if meeting.summary is None or meeting.summary.generation_method != "seeded":
        return True
    if meeting.summary.updated_at - meeting.created_at > grace:
        return True
    for item in meeting.action_items:
        if item.updated_at - item.created_at > grace:
            return True
    return False


def _populate_meeting_children(
    db: Session,
    meeting: Meeting,
    item: dict,
    seed_ts,
) -> None:
    """Insert participants, transcript segments, summary, chapters, tasks, and bookmarks."""
    participant_by_name: dict[str, Participant] = {}
    for p_data in item["participants"]:
        participant = Participant(
            meeting_id=meeting.id,
            name=p_data["name"],
            email=p_data.get("email"),
            avatar_color=p_data.get("avatar_color"),
            role=p_data.get("role"),
        )
        db.add(participant)
        participant_by_name[p_data["name"]] = participant
    db.flush()

    segment_by_seq: dict[int, TranscriptSegment] = {}
    for s_data in item["segments"]:
        speaker = participant_by_name[s_data["speaker"]]
        segment = TranscriptSegment(
            meeting_id=meeting.id,
            participant_id=speaker.id,
            start_ms=s_data["start_ms"],
            end_ms=s_data["end_ms"],
            sequence_number=s_data["sequence_number"],
            text=s_data["text"],
        )
        db.add(segment)
        segment_by_seq[s_data["sequence_number"]] = segment
    db.flush()

    summary_data = item["summary"]
    key_points = [
        {
            "text": kp["text"],
            "source_segment_id": segment_by_seq[kp["source_sequence"]].id
            if kp.get("source_sequence") in segment_by_seq
            else None,
            "timestamp_ms": kp.get("timestamp_ms"),
        }
        for kp in summary_data.get("key_points", [])
    ]
    decisions = [
        {
            "text": dec["text"],
            "source_segment_id": segment_by_seq[dec["source_sequence"]].id
            if dec.get("source_sequence") in segment_by_seq
            else None,
            "timestamp_ms": dec.get("timestamp_ms"),
        }
        for dec in summary_data.get("decisions", [])
    ]
    summary = Summary(
        meeting_id=meeting.id,
        overview=summary_data["overview"],
        key_points=key_points,
        decisions=decisions,
        generation_method=summary_data["generation_method"],
        updated_at=seed_ts,
    )
    db.add(summary)

    for c_data in item.get("chapters", []):
        chapter = Chapter(
            meeting_id=meeting.id,
            title=c_data["title"],
            description=c_data.get("description"),
            start_ms=c_data["start_ms"],
            end_ms=c_data["end_ms"],
        )
        db.add(chapter)

    for a_data in item.get("action_items", []):
        assignee = participant_by_name.get(a_data["assignee"]) if a_data.get("assignee") else None
        src_seg = segment_by_seq.get(a_data["source_sequence"]) if a_data.get("source_sequence") else None
        action_item = ActionItem(
            meeting_id=meeting.id,
            assignee_id=assignee.id if assignee else None,
            source_segment_id=src_seg.id if src_seg else None,
            description=a_data["description"],
            status=a_data["status"],
            due_date=a_data.get("due_date"),
            completed_at=a_data.get("completed_at"),
            created_at=seed_ts,
            updated_at=seed_ts,
        )
        db.add(action_item)

    for b_data in item.get("bookmarks", []):
        src_seg = segment_by_seq.get(b_data["source_sequence"])
        if src_seg is not None:
            bookmark = Bookmark(
                meeting_id=meeting.id,
                segment_id=src_seg.id,
                note=b_data.get("note"),
                created_at=seed_ts,
            )
            db.add(bookmark)


def _insert_seeded_meeting(db: Session, item: dict) -> Meeting:
    """Create a fresh seeded meeting and all owned child records."""
    seed_ts = utcnow()
    meeting = Meeting(
        title=item["title"],
        meeting_date=item["meeting_date"],
        duration_ms=item["duration_ms"],
        media_url=item["media_url"],
        source_type=item["source_type"],
        language=item["language"],
        seed_key=item["seed_key"],
        created_at=seed_ts,
        updated_at=seed_ts,
    )
    db.add(meeting)
    db.flush()
    _populate_meeting_children(db, meeting, item, seed_ts)
    db.flush()
    db.execute(
        update(Meeting)
        .where(Meeting.id == meeting.id)
        .values(created_at=seed_ts, updated_at=seed_ts)
    )
    db.commit()
    return meeting


def seed_database(db: Session) -> dict[str, int]:
    """Insert seeded meetings if their seed_key does not yet exist."""
    inserted = 0
    skipped = 0

    for item in SEED_MEETINGS:
        existing_id = db.scalar(
            select(Meeting.id).where(Meeting.seed_key == item["seed_key"])
        )
        if existing_id is not None:
            skipped += 1
            continue

        _insert_seeded_meeting(db, item)
        inserted += 1

    return {"inserted": inserted, "skipped": skipped}


def refresh_seeded_meetings(db: Session, *, force: bool = False) -> dict[str, int]:
    """Refresh seeded meetings in-place without deleting user-created records.

    User-created and imported meetings (`seed_key is None`) are never touched.
    User-edited seeded meetings are skipped unless `force=True`.
    """
    inserted = 0
    updated = 0
    preserved_edited = 0

    for item in SEED_MEETINGS:
        meeting = db.scalar(
            select(Meeting)
            .options(selectinload(Meeting.summary), selectinload(Meeting.action_items))
            .where(Meeting.seed_key == item["seed_key"])
        )
        if meeting is None:
            _insert_seeded_meeting(db, item)
            inserted += 1
            continue

        if not force and _is_seeded_meeting_edited(meeting):
            preserved_edited += 1
            continue

        seed_ts = utcnow()
        # Clear owned child records in dependency order so FTS5 delete triggers run cleanly
        db.execute(delete(Bookmark).where(Bookmark.meeting_id == meeting.id))
        db.execute(delete(ActionItem).where(ActionItem.meeting_id == meeting.id))
        db.execute(delete(Chapter).where(Chapter.meeting_id == meeting.id))
        db.execute(delete(Summary).where(Summary.meeting_id == meeting.id))
        db.execute(delete(TranscriptSegment).where(TranscriptSegment.meeting_id == meeting.id))
        db.execute(delete(Participant).where(Participant.meeting_id == meeting.id))
        db.flush()
        db.expire(meeting)

        meeting.title = item["title"]
        meeting.meeting_date = item["meeting_date"]
        meeting.duration_ms = item["duration_ms"]
        meeting.media_url = item["media_url"]
        meeting.source_type = item["source_type"]
        meeting.language = item["language"]
        db.flush()

        _populate_meeting_children(db, meeting, item, seed_ts)
        db.flush()
        db.execute(
            update(Meeting)
            .where(Meeting.id == meeting.id)
            .values(created_at=seed_ts, updated_at=seed_ts)
        )
        db.commit()
        updated += 1

    return {
        "inserted": inserted,
        "updated": updated,
        "preserved_edited": preserved_edited,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed or safely refresh demo meetings.")
    parser.add_argument(
        "--refresh-seeded",
        action="store_true",
        help="Update unedited seeded meetings in-place while preserving user records.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="With --refresh-seeded, overwrite user-edited seeded meetings too (never user-created ones).",
    )
    parser.add_argument(
        "--if-empty",
        action="store_true",
        help="Seed only when the meetings table has zero rows (safe for production startup).",
    )
    args = parser.parse_args()

    with SessionLocal() as db:
        if args.if_empty:
            existing_count = db.scalar(select(func.count(Meeting.id))) or 0
            if existing_count > 0:
                print(f"Seed skipped: database already contains {existing_count} meeting(s).")
                return
        if args.refresh_seeded:
            result = refresh_seeded_meetings(db, force=args.force)
            print(
                "Seed refresh complete: "
                f"inserted={result['inserted']}, "
                f"updated={result['updated']}, "
                f"preserved_edited={result['preserved_edited']}"
            )
        else:
            result = seed_database(db)
            print(f"Seed complete: inserted={result['inserted']}, skipped={result['skipped']}")


if __name__ == "__main__":
    main()
