"""Integration tests for Meetings, Import, Transcripts, Summaries, Chapters, and Action Items."""

from datetime import datetime
import json

from sqlalchemy import select, text

from app.models import Meeting, Participant, TranscriptSegment
from seeds.seed import seed_database


def test_seeded_meetings_list_filtering_and_sorting(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    # Default sort: newest first
    resp = client.get("/api/v1/meetings?limit=20")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 8
    dates = [item["meeting_date"] for item in data["items"]]
    assert dates == sorted(dates, reverse=True)

    # Title query filter
    q_resp = client.get("/api/v1/meetings?q=Sprint")
    assert q_resp.status_code == 200
    assert q_resp.json()["total"] == 1
    assert "Sprint Planning" in q_resp.json()["items"][0]["title"]

    # Participant filter
    p_resp = client.get("/api/v1/meetings?participant=Elena")
    assert p_resp.status_code == 200
    assert p_resp.json()["total"] == 1
    assert "Onboarding" in p_resp.json()["items"][0]["title"]

    # Date range filter
    d_resp = client.get("/api/v1/meetings?date_from=2026-12-10T00:00:00&date_to=2026-12-12T23:59:59")
    assert d_resp.status_code == 200
    assert d_resp.json()["total"] == 3


def test_meeting_crud_and_cascade_deletion(db_and_client):
    Session, client = db_and_client

    create_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "Design Sync",
            "meeting_date": "2026-12-12T12:00:00Z",
            "duration_ms": 60000,
            "participants": [{"name": "Aditya"}, {"name": "Sneha"}],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    meeting_id = created["id"]
    assert len(created["participants"]) == 2

    # Edit title & participants
    aditya_id = created["participants"][0]["id"]
    patch_resp = client.patch(
        f"/api/v1/meetings/{meeting_id}",
        json={
            "title": "Updated Design Sync",
            "participants": [
                {"id": aditya_id, "name": "Aditya K"},
                {"name": "Rahul"},
            ],
        },
    )
    assert patch_resp.status_code == 200
    updated = patch_resp.json()
    assert updated["title"] == "Updated Design Sync"
    assert [p["name"] for p in updated["participants"]] == ["Aditya K", "Rahul"]

    # Delete meeting -> 204 and cascades
    del_resp = client.delete(f"/api/v1/meetings/{meeting_id}")
    assert del_resp.status_code == 204
    assert client.get(f"/api/v1/meetings/{meeting_id}").status_code == 404

    with Session() as db:
        assert db.scalar(select(Meeting.id).where(Meeting.id == meeting_id)) is None
        assert db.scalar(select(Participant.id).where(Participant.meeting_id == meeting_id)) is None


def test_atomic_import_and_rollback_on_failure(db_and_client):
    Session, client = db_and_client

    # Preview valid TXT
    txt = "[00:00] Aditya: Kickoff.\n[00:12] Rahul: Ready to test.\n"
    prev_resp = client.post(
        "/api/v1/meetings/import/preview",
        json={"title": "Import Test", "format": "txt", "content": txt},
    )
    assert prev_resp.status_code == 200
    assert len(prev_resp.json()["segments"]) == 2
    assert prev_resp.json()["estimated_timestamps"] is False

    # Import valid JSON via multipart file upload
    json_bytes = json.dumps(
        {
            "title": "Multipart Import",
            "segments": [
                {"speaker": "Aditya", "start_ms": 0, "end_ms": 4000, "text": "Hello"},
                {"speaker": "Priya", "start_ms": 4000, "end_ms": 9000, "text": "We agreed on scope."},
            ],
        }
    ).encode("utf-8")
    imp_resp = client.post(
        "/api/v1/meetings/import",
        files={"file": ("sprint.json", json_bytes, "application/json")},
    )
    assert imp_resp.status_code == 201
    imported = imp_resp.json()
    assert imported["source_type"] == "imported"
    assert imported["segments_count"] == 2
    assert imported["summary"]["generation_method"] == "mock"

    # Invalid import must fail with 400 and leave zero partial rows
    bad_resp = client.post(
        "/api/v1/meetings/import",
        json={"title": "Should Rollback", "format": "txt", "content": "[00:20] A: Late\n[00:05] B: Early"},
    )
    assert bad_resp.status_code == 400

    with Session() as db:
        titles = db.scalars(select(Meeting.title)).all()
        assert "Should Rollback" not in titles


def test_exported_txt_transcript_roundtrip_import(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    source_meeting = client.get("/api/v1/meetings?limit=1").json()["items"][0]
    export_resp = client.get(f"/api/v1/meetings/{source_meeting['id']}/export?format=txt")
    assert export_resp.status_code == 200
    exported_bytes = export_resp.content

    preview_resp = client.post(
        "/api/v1/meetings/import/preview",
        files={"file": ("exported.txt", exported_bytes, "text/plain")},
    )
    assert preview_resp.status_code == 200
    preview_data = preview_resp.json()
    assert preview_data["title"] == source_meeting["title"]
    assert preview_data["estimated_timestamps"] is False
    assert len(preview_data["segments"]) >= 1

    import_resp = client.post(
        "/api/v1/meetings/import",
        files={"file": ("exported.txt", exported_bytes, "text/plain")},
    )
    assert import_resp.status_code == 201
    imported = import_resp.json()
    assert imported["title"] == source_meeting["title"]
    assert imported["source_type"] == "imported"
    assert imported["segments_count"] == len(preview_data["segments"])


def test_transcript_editing_and_cross_meeting_isolation(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    m1 = client.get("/api/v1/meetings?limit=2").json()["items"][0]
    m2 = client.get("/api/v1/meetings?limit=2").json()["items"][1]
    m1_id, m2_id = m1["id"], m2["id"]
    m2_participant_id = m2["participants"][0]["id"]

    tr_resp = client.get(f"/api/v1/meetings/{m1_id}/transcript")
    assert tr_resp.status_code == 200
    first_seg = tr_resp.json()["segments"][0]

    # Edit text persists
    edit_resp = client.patch(
        f"/api/v1/meetings/{m1_id}/transcript/{first_seg['id']}",
        json={"text": "Edited opening statement."},
    )
    assert edit_resp.status_code == 200
    assert edit_resp.json()["text"] == "Edited opening statement."

    # Cross-meeting participant rejected
    cross_resp = client.patch(
        f"/api/v1/meetings/{m1_id}/transcript/{first_seg['id']}",
        json={"participant_id": m2_participant_id},
    )
    assert cross_resp.status_code == 400

    # Segment exceeding meeting duration rejected
    bounds_resp = client.post(
        f"/api/v1/meetings/{m1_id}/transcript",
        json={
            "participant_id": m1["participants"][0]["id"],
            "start_ms": m1["duration_ms"] - 1000,
            "end_ms": m1["duration_ms"] + 5000,
            "text": "Past end",
        },
    )
    assert bounds_resp.status_code == 400

    # Verify FTS5 delete triggers stay clean when deleting meeting
    del_resp = client.delete(f"/api/v1/meetings/{m1_id}")
    assert del_resp.status_code == 204
    with Session() as db:
        fts_hits = db.execute(
            text("SELECT rowid FROM transcript_segments_fts WHERE transcript_segments_fts MATCH 'Edited'")
        ).all()
        assert fts_hits == []


def test_action_items_chapters_and_summary_protection(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    meetings = client.get("/api/v1/meetings?limit=2").json()["items"]
    m1_id, m2_id = meetings[0]["id"], meetings[1]["id"]
    assignee_id = meetings[0]["participants"][0]["id"]
    m2_seg_id = client.get(f"/api/v1/meetings/{m2_id}/transcript").json()["segments"][0]["id"]
    m1_seg_id = client.get(f"/api/v1/meetings/{m1_id}/transcript").json()["segments"][0]["id"]

    # Reject cross-meeting source segment
    bad_ai = client.post(
        f"/api/v1/meetings/{m1_id}/action-items",
        json={"description": "Invalid cross ref", "source_segment_id": m2_seg_id},
    )
    assert bad_ai.status_code == 400

    # Create, complete, reopen, delete action item
    ai_resp = client.post(
        f"/api/v1/meetings/{m1_id}/action-items",
        json={
            "description": "Ship backend integration tests",
            "assignee_id": assignee_id,
            "source_segment_id": m1_seg_id,
            "due_date": "2026-12-20",
        },
    )
    assert ai_resp.status_code == 201
    ai_id = ai_resp.json()["id"]
    assert ai_resp.json()["status"] == "pending"
    assert ai_resp.json()["completed_at"] is None

    comp_resp = client.patch(f"/api/v1/action-items/{ai_id}", json={"status": "completed"})
    assert comp_resp.status_code == 200
    assert comp_resp.json()["status"] == "completed"
    assert comp_resp.json()["completed_at"] is not None

    reopen_resp = client.patch(f"/api/v1/action-items/{ai_id}", json={"status": "pending"})
    assert reopen_resp.status_code == 200
    assert reopen_resp.json()["status"] == "pending"
    assert reopen_resp.json()["completed_at"] is None

    assert client.delete(f"/api/v1/action-items/{ai_id}").status_code == 204

    # Chapter CRUD
    chap_resp = client.post(
        f"/api/v1/meetings/{m1_id}/chapters",
        json={"title": "Wrap Up", "start_ms": 1000, "end_ms": 5000},
    )
    assert chap_resp.status_code == 201
    chap_id = chap_resp.json()["id"]
    assert client.patch(
        f"/api/v1/meetings/{m1_id}/chapters/{chap_id}",
        json={"title": "Final Wrap Up"},
    ).status_code == 200
    assert client.delete(f"/api/v1/meetings/{m1_id}/chapters/{chap_id}").status_code == 204

    # Summary manual edit protection
    assert client.patch(
        f"/api/v1/meetings/{m1_id}/summary",
        json={"overview": "Hand-edited summary notes."},
    ).status_code == 200

    conflict_resp = client.post(f"/api/v1/meetings/{m1_id}/summary/generate", json={"force": False})
    assert conflict_resp.status_code == 409

    force_resp = client.post(f"/api/v1/meetings/{m1_id}/summary/generate", json={"force": True})
    assert force_resp.status_code == 200
    assert force_resp.json()["generation_method"] == "mock"


def test_utc_timezone_contract_and_patch_preserves_timestamp(db_and_client):
    _Session, client = db_and_client

    # Create using Asia/Kolkata (+05:30) timestamp with seconds precision
    create_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "IST Timezone Contract Sync",
            "meeting_date": "2026-12-12T15:00:45+05:30",
            "duration_ms": 60000,
            "participants": [{"name": "Aditya"}],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    meeting_id = created["id"]

    # Backend must normalize to UTC and serialize explicit Z / +00:00 suffix
    assert created["meeting_date"].endswith("Z") or created["meeting_date"].endswith("+00:00")
    assert created["meeting_date"].startswith("2026-12-12T09:30:45")
    assert created["created_at"].endswith("Z") or created["created_at"].endswith("+00:00")

    # Editing title without passing meeting_date must preserve exact original timestamp
    patch_resp = client.patch(
        f"/api/v1/meetings/{meeting_id}",
        json={"title": "IST Timezone Contract Sync Updated"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["meeting_date"] == created["meeting_date"]
