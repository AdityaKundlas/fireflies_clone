"""Idempotent database seed script.

Safely inserts initial realistic meetings without overwriting existing user
modifications (checked via unique meeting `seed_key`).
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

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
from seeds.data.meetings_seed import SEED_MEETINGS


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

        meeting = Meeting(
            title=item["title"],
            meeting_date=item["meeting_date"],
            duration_ms=item["duration_ms"],
            media_url=item["media_url"],
            source_type=item["source_type"],
            language=item["language"],
            seed_key=item["seed_key"],
        )
        db.add(meeting)
        db.flush()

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
            )
            db.add(action_item)

        for b_data in item.get("bookmarks", []):
            src_seg = segment_by_seq.get(b_data["source_sequence"])
            if src_seg is not None:
                bookmark = Bookmark(
                    meeting_id=meeting.id,
                    segment_id=src_seg.id,
                    note=b_data.get("note"),
                )
                db.add(bookmark)

        db.commit()
        inserted += 1

    return {"inserted": inserted, "skipped": skipped}


def main() -> None:
    with SessionLocal() as db:
        result = seed_database(db)
        print(f"Seed complete: inserted={result['inserted']}, skipped={result['skipped']}")


if __name__ == "__main__":
    main()
