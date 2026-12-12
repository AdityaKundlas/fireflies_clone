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
from seeds.seed import seed_database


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
