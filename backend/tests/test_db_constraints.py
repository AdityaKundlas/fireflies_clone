"""Database constraint and seed idempotency tests."""

from datetime import datetime
import sqlite3

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app.database import Base, create_app_engine
from app.main import app
from app.models import ActionItem, Bookmark, Meeting, Participant, Summary, TranscriptSegment
from seeds.data.meetings_seed import SEED_MEETINGS
from seeds.seed import refresh_seeded_meetings, seed_database


@pytest.fixture()
def test_session(tmp_path):
    db_file = tmp_path / "test_constraints.db"
    engine = create_app_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)
    with Session() as session:
        yield session
    engine.dispose()


def test_sqlite_foreign_keys_enabled(test_session):
    fk_val = test_session.execute(text("PRAGMA foreign_keys")).scalar_one()
    assert fk_val == 1


def test_meeting_constraints(test_session):
    bad_duration = Meeting(
        title="Invalid Duration",
        meeting_date=datetime(2026, 12, 12, 10, 0, 0),
        duration_ms=-100,
        source_type="manual",
    )
    test_session.add(bad_duration)
    with pytest.raises(IntegrityError):
        test_session.commit()
    test_session.rollback()

    bad_source = Meeting(
        title="Invalid Source",
        meeting_date=datetime(2026, 12, 12, 10, 0, 0),
        duration_ms=1000,
        source_type="bot",
    )
    test_session.add(bad_source)
    with pytest.raises(IntegrityError):
        test_session.commit()
    test_session.rollback()


def test_segment_constraints_and_cascades(test_session):
    meeting = Meeting(
        title="Architecture Check",
        meeting_date=datetime(2026, 12, 12, 10, 0, 0),
        duration_ms=60000,
        source_type="manual",
    )
    test_session.add(meeting)
    test_session.flush()

    speaker = Participant(meeting_id=meeting.id, name="Aditya")
    test_session.add(speaker)
    test_session.flush()

    bad_seg = TranscriptSegment(
        meeting_id=meeting.id,
        participant_id=speaker.id,
        start_ms=5000,
        end_ms=5000,
        sequence_number=1,
        text="Invalid range",
    )
    test_session.add(bad_seg)
    with pytest.raises(IntegrityError):
        test_session.commit()
    test_session.rollback()

    # Re-create valid parent after rollback
    meeting = Meeting(
        title="Cascade Test",
        meeting_date=datetime(2026, 12, 12, 10, 0, 0),
        duration_ms=60000,
        source_type="manual",
    )
    test_session.add(meeting)
    test_session.flush()
    speaker = Participant(meeting_id=meeting.id, name="Aditya")
    test_session.add(speaker)
    test_session.flush()

    seg = TranscriptSegment(
        meeting_id=meeting.id,
        participant_id=speaker.id,
        start_ms=0,
        end_ms=10000,
        sequence_number=1,
        text="Hello team",
    )
    test_session.add(seg)
    test_session.flush()

    summary = Summary(
        meeting_id=meeting.id,
        overview="Brief sync",
        key_points=[],
        decisions=[],
        generation_method="manual",
    )
    action = ActionItem(
        meeting_id=meeting.id,
        assignee_id=speaker.id,
        source_segment_id=seg.id,
        description="Follow up",
        status="pending",
    )
    bookmark = Bookmark(meeting_id=meeting.id, segment_id=seg.id, note="Important")
    test_session.add_all([summary, action, bookmark])
    test_session.commit()

    # Duplicate bookmark on same segment should fail
    dup_bm = Bookmark(meeting_id=meeting.id, segment_id=seg.id, note="Duplicate")
    test_session.add(dup_bm)
    with pytest.raises(IntegrityError):
        test_session.commit()
    test_session.rollback()

    # Cascade delete meeting removes child rows
    test_session.execute(text("DELETE FROM meetings WHERE id = :id"), {"id": meeting.id})
    test_session.commit()

    assert test_session.scalar(select(Participant.id)) is None
    assert test_session.scalar(select(TranscriptSegment.id)) is None
    assert test_session.scalar(select(Summary.id)) is None
    assert test_session.scalar(select(ActionItem.id)) is None
    assert test_session.scalar(select(Bookmark.id)) is None


def test_seed_is_idempotent_and_preserves_edits(test_session):
    first = seed_database(test_session)
    assert first == {"inserted": 8, "skipped": 0}

    meeting = test_session.scalar(
        select(Meeting).where(Meeting.seed_key == "seed-sprint-planning-q4")
    )
    assert meeting is not None
    meeting.title = "User Edited Sprint Title"
    test_session.commit()

    second = seed_database(test_session)
    assert second == {"inserted": 0, "skipped": 8}

    refreshed = test_session.scalar(
        select(Meeting).where(Meeting.seed_key == "seed-sprint-planning-q4")
    )
    assert refreshed is not None
    assert refreshed.title == "User Edited Sprint Title"


def test_seed_fixtures_internal_consistency():
    assert len(SEED_MEETINGS) == 8
    seen_keys: set[str] = set()
    for item in SEED_MEETINGS:
        assert item["seed_key"] not in seen_keys
        seen_keys.add(item["seed_key"])

        duration = item["duration_ms"]
        segments = item["segments"]
        assert len(segments) >= 5
        assert segments[-1]["end_ms"] == duration

        speaker_names = {p["name"] for p in item["participants"]}
        prev_end = 0
        seq_map = {}
        for idx, seg in enumerate(segments, start=1):
            assert seg["sequence_number"] == idx
            assert seg["speaker"] in speaker_names
            assert 0 <= seg["start_ms"] < seg["end_ms"] <= duration
            assert seg["start_ms"] >= prev_end
            prev_end = seg["end_ms"]
            seq_map[idx] = seg

        for ch in item.get("chapters", []):
            assert 0 <= ch["start_ms"] < ch["end_ms"] <= duration

        for kp in item["summary"].get("key_points", []):
            seq = kp.get("source_sequence")
            assert seq in seq_map
            assert kp["timestamp_ms"] == seq_map[seq]["start_ms"]

        for dec in item["summary"].get("decisions", []):
            seq = dec.get("source_sequence")
            assert seq in seq_map
            assert dec["timestamp_ms"] == seq_map[seq]["start_ms"]

        for task in item.get("action_items", []):
            if task.get("assignee"):
                assert task["assignee"] in speaker_names
            if task.get("source_sequence"):
                assert task["source_sequence"] in seq_map

        for bm in item.get("bookmarks", []):
            assert bm["source_sequence"] in seq_map


def test_refresh_seeded_preserves_user_records_and_edits(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        assert seed_database(db) == {"inserted": 8, "skipped": 0}

    # Create a user meeting via API (seed_key = None)
    create_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "User Custom Strategy Call",
            "meeting_date": "2026-12-12T12:00:00Z",
            "duration_ms": 60000,
            "participants": [{"name": "Test Lead"}],
        },
    )
    assert create_resp.status_code == 201
    user_meeting_id = create_resp.json()["id"]

    # Simulate an older unedited seeded meeting & a user-edited seeded meeting
    with Session() as db:
        edited_meeting = db.scalar(
            select(Meeting).where(Meeting.seed_key == "seed-sprint-planning-q4")
        )
        unedited_meeting = db.scalar(
            select(Meeting).where(Meeting.seed_key == "seed-roadmap-review-h1")
        )
        assert edited_meeting is not None and unedited_meeting is not None

        # User edits Sprint Planning metadata via API below, and Roadmap looks untouched but stale
        unedited_meeting.title = "Stale Seed Title"
        db.commit()
        from sqlalchemy import update
        db.execute(
            update(Meeting)
            .where(Meeting.id == unedited_meeting.id)
            .values(updated_at=unedited_meeting.created_at)
        )
        db.commit()

    import time
    time.sleep(0.05)

    patch_resp = client.patch(
        f"/api/v1/meetings/{edited_meeting.id}",
        json={"title": "User Customized Sprint Notes"},
    )
    assert patch_resp.status_code == 200

    # Safe refresh updates unedited seeded record, preserves user-edited & user-created records
    with Session() as db:
        result = refresh_seeded_meetings(db, force=False)
        assert result["updated"] == 7
        assert result["preserved_edited"] == 1

        preserved_user = db.get(Meeting, user_meeting_id)
        preserved_edited = db.get(Meeting, edited_meeting.id)
        updated_seed = db.get(Meeting, unedited_meeting.id)
        assert preserved_user is not None and preserved_user.title == "User Custom Strategy Call"
        assert preserved_edited is not None and preserved_edited.title == "User Customized Sprint Notes"
        assert updated_seed is not None and updated_seed.title == "Product Roadmap Review — H1 Priorities"

    # Force refresh restores all seeded meetings without removing user-created meeting
    with Session() as db:
        forced = refresh_seeded_meetings(db, force=True)
        assert forced == {"inserted": 0, "updated": 8, "preserved_edited": 0}
        assert db.get(Meeting, user_meeting_id) is not None
        assert db.get(Meeting, edited_meeting.id).title == "Engineering Sprint Planning — Q4 Release"


def test_health_endpoint(tmp_path, monkeypatch):
    from app import main as main_mod
    from app.database import get_db

    db_file = tmp_path / "health.db"
    engine = create_app_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)

    def _override_db():
        with Session() as s:
            yield s

    main_mod.app.dependency_overrides[get_db] = _override_db
    try:
        client = TestClient(app)
        resp = client.get("/health")
        assert resp.status_code == 200
        payload = resp.json()
        assert payload["status"] == "ok"
        assert payload["database"] == "connected"
    finally:
        main_mod.app.dependency_overrides.clear()
        engine.dispose()
