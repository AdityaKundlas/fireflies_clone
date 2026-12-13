"""Regression tests for backend audit hardening fixes (Milestone A)."""

import asyncio
import json

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.core.exceptions import ConflictError, PayloadTooLargeError
from app.core.request_limits import read_bounded_body
from app.models import TranscriptSegment
from app.schemas.transcript import TranscriptSegmentCreate
from app.services import transcript_service
from app.utils.time_format import format_ms_timestamp


def test_read_bounded_body_streaming_and_spoofed_content_length():
    class _ChunkedRequest:
        def __init__(self, headers: dict[str, str], chunks: list[bytes]) -> None:
            self.headers = headers
            self._chunks = chunks
            self.chunks_read = 0

        async def stream(self):
            for c in self._chunks:
                self.chunks_read += 1
                yield c

    # 1. Oversized Content-Length rejects immediately without reading stream chunks
    early_req = _ChunkedRequest({"content-length": "500"}, [b"a" * 500])
    with pytest.raises(PayloadTooLargeError):
        asyncio.run(read_bounded_body(early_req, max_bytes=100))  # type: ignore[arg-type]
    assert early_req.chunks_read == 0

    # 2. Spoofed small Content-Length still aborts mid-stream before buffering tail chunks
    spoofed_req = _ChunkedRequest(
        {"content-length": "10"},
        [b"a" * 60, b"b" * 60, b"c" * 1000],
    )
    with pytest.raises(PayloadTooLargeError):
        asyncio.run(read_bounded_body(spoofed_req, max_bytes=100))  # type: ignore[arg-type]
    assert spoofed_req.chunks_read == 2  # Never reads the third 1000-byte chunk

    # 3. Valid chunked stream without Content-Length succeeds
    ok_req = _ChunkedRequest({}, [b"hello ", b"world"])
    assert asyncio.run(read_bounded_body(ok_req, max_bytes=100)) == b"hello world"  # type: ignore[arg-type]


def test_import_and_preview_reject_oversized_payloads_with_413(db_and_client, monkeypatch):
    _Session, client = db_and_client
    monkeypatch.setenv("MAX_IMPORT_BYTES", "120")
    get_settings.cache_clear()

    valid_txt = "[00:00] A: Hi.\n[00:05] B: Ok."
    assert (
        client.post(
            "/api/v1/meetings/import/preview",
            json={"title": "Small Preview", "format": "txt", "content": valid_txt},
        ).status_code
        == 200
    )

    # Oversized JSON preview & import -> 413
    oversized_content = "[00:00] A: " + ("x" * 200)
    prev_413 = client.post(
        "/api/v1/meetings/import/preview",
        json={"title": "Too Big", "format": "txt", "content": oversized_content},
    )
    assert prev_413.status_code == 413

    imp_413 = client.post(
        "/api/v1/meetings/import",
        json={"title": "Too Big", "format": "txt", "content": oversized_content},
    )
    assert imp_413.status_code == 413

    # Oversized multipart file -> 413
    mp_413 = client.post(
        "/api/v1/meetings/import",
        files={"file": ("big.txt", oversized_content.encode("utf-8"), "text/plain")},
    )
    assert mp_413.status_code == 413

    # Oversized multipart metadata envelope (> max_bytes + 65536) -> 413
    huge_meta = "m" * 70000
    mp_meta_413 = client.post(
        "/api/v1/meetings/import",
        data={"title": huge_meta, "format": "txt", "content": valid_txt},
    )
    assert mp_meta_413.status_code == 413


def test_duplicate_sequence_number_409_and_concurrency_rollback(db_and_client, monkeypatch):
    Session, client = db_and_client

    create = client.post(
        "/api/v1/meetings",
        json={
            "title": "Sequence Test",
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_ms": 60000,
            "participants": [{"name": "Alex"}],
        },
    )
    assert create.status_code == 201
    m_id = create.json()["id"]
    p_id = create.json()["participants"][0]["id"]

    s1 = client.post(
        f"/api/v1/meetings/{m_id}/transcript",
        json={"participant_id": p_id, "start_ms": 0, "end_ms": 5000, "sequence_number": 1, "text": "Turn 1"},
    )
    assert s1.status_code == 201

    # Explicit duplicate sequence_number -> 409 Conflict
    dup = client.post(
        f"/api/v1/meetings/{m_id}/transcript",
        json={"participant_id": p_id, "start_ms": 5000, "end_ms": 10000, "sequence_number": 1, "text": "Dup"},
    )
    assert dup.status_code == 409
    assert dup.json()["code"] == "DUPLICATE_SEQUENCE_NUMBER"

    # Simulated concurrent race bypassing pre-check -> hits SQLite UNIQUE, rolls back & returns 409
    with Session() as db:
        orig_scalar = db.scalar
        state = {"bypassed": False}

        def _bypass_once(stmt, *args, **kwargs):
            if not state["bypassed"] and "transcript_segments" in str(stmt):
                state["bypassed"] = True
                return None
            return orig_scalar(stmt, *args, **kwargs)

        monkeypatch.setattr(db, "scalar", _bypass_once)
        with pytest.raises(ConflictError) as exc_info:
            transcript_service.create_segment(
                db,
                m_id,
                TranscriptSegmentCreate(
                    participant_id=p_id,
                    start_ms=5000,
                    end_ms=10000,
                    sequence_number=1,
                    text="Concurrent Dup",
                ),
            )
        assert exc_info.value.code == "DUPLICATE_SEQUENCE_NUMBER"
        # Transaction rolled back cleanly; session remains usable
        rows = db.scalars(select(TranscriptSegment).where(TranscriptSegment.meeting_id == m_id)).all()
        assert len(rows) == 1

    # Unrelated IntegrityError must NOT be misclassified as 409 DUPLICATE_SEQUENCE_NUMBER
    with Session() as db:
        def _fake_commit():
            raise IntegrityError(
                "INSERT",
                {},
                Exception("CHECK constraint failed: ck_segments_end_after_start"),
            )

        monkeypatch.setattr(db, "commit", _fake_commit)
        with pytest.raises(IntegrityError):
            transcript_service.create_segment(
                db,
                m_id,
                TranscriptSegmentCreate(
                    participant_id=p_id,
                    start_ms=5000,
                    end_ms=10000,
                    sequence_number=2,
                    text="Other failure",
                ),
            )


def test_whitespace_validation_rejects_blank_required_fields_with_422(db_and_client):
    _Session, client = db_and_client

    # Blank meeting title -> 422
    assert (
        client.post(
            "/api/v1/meetings",
            json={
                "title": "   \t\n ",
                "meeting_date": "2026-12-12T10:00:00Z",
                "duration_ms": 10000,
                "participants": [{"name": "Alex"}],
            },
        ).status_code
        == 422
    )

    # Blank participant name -> 422
    assert (
        client.post(
            "/api/v1/meetings",
            json={
                "title": "Valid Title",
                "meeting_date": "2026-12-12T10:00:00Z",
                "duration_ms": 10000,
                "participants": [{"name": "   "}],
            },
        ).status_code
        == 422
    )

    # Valid padded title is trimmed, optional fields stay None
    ok_resp = client.post(
        "/api/v1/meetings",
        json={
            "title": "  Trimmed Title  ",
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_ms": 60000,
            "participants": [{"name": "  Priya  ", "role": None}],
        },
    )
    assert ok_resp.status_code == 201
    m_id = ok_resp.json()["id"]
    p_id = ok_resp.json()["participants"][0]["id"]
    assert ok_resp.json()["title"] == "Trimmed Title"
    assert ok_resp.json()["participants"][0]["name"] == "Priya"

    # Update with whitespace title -> 422; update omitting title preserves existing title
    assert client.patch(f"/api/v1/meetings/{m_id}", json={"title": "   "}).status_code == 422
    keep_resp = client.patch(f"/api/v1/meetings/{m_id}", json={"language": "English (US)"})
    assert keep_resp.status_code == 200
    assert keep_resp.json()["title"] == "Trimmed Title"

    # Blank action item description, chapter title, segment text -> 422
    assert (
        client.post(
            f"/api/v1/meetings/{m_id}/action-items",
            json={"description": "   ", "assignee_id": p_id},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/meetings/{m_id}/chapters",
            json={"title": "  ", "start_ms": 0, "end_ms": 5000, "description": None},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/v1/meetings/{m_id}/transcript",
            json={"participant_id": p_id, "start_ms": 0, "end_ms": 5000, "text": "   "},
        ).status_code
        == 422
    )


def test_delete_segment_cleans_dangling_summary_refs_transactionally(db_and_client, monkeypatch):
    Session, client = db_and_client

    imp = client.post(
        "/api/v1/meetings/import",
        json={
            "title": "Summary Cleanup Check",
            "format": "json",
            "content": json.dumps(
                {
                    "segments": [
                        {"speaker": "Aditya", "start_ms": 0, "end_ms": 5000, "text": "First point."},
                        {"speaker": "Rahul", "start_ms": 5000, "end_ms": 10000, "text": "We agreed on deployment."},
                    ]
                }
            ),
        },
    )
    assert imp.status_code == 201
    m_id = imp.json()["id"]
    segs = client.get(f"/api/v1/meetings/{m_id}/transcript").json()["segments"]
    seg_a, seg_b = segs[0]["id"], segs[1]["id"]

    # Attach both segments to Summary key_points & decisions
    sum_patch = client.patch(
        f"/api/v1/meetings/{m_id}/summary",
        json={
            "overview": "Overview stays intact.",
            "key_points": [
                {"text": "KP linked to A", "source_segment_id": seg_a, "timestamp_ms": 0},
                {"text": "KP linked to B", "source_segment_id": seg_b, "timestamp_ms": 5000},
            ],
            "decisions": [
                {"text": "Decision linked to A", "source_segment_id": seg_a, "timestamp_ms": 0},
            ],
        },
    )
    assert sum_patch.status_code == 200

    # Rollback test if commit fails inside delete_segment -> neither segment nor summary changes
    with Session() as db:
        def _boom():
            raise RuntimeError("simulated disk error")

        monkeypatch.setattr(db, "commit", _boom)
        with pytest.raises(RuntimeError):
            transcript_service.delete_segment(db, m_id, seg_a)

    # Verify seg_a and summary refs still untouched after rollback
    assert len(client.get(f"/api/v1/meetings/{m_id}/transcript").json()["segments"]) == 2
    sum_before = client.get(f"/api/v1/meetings/{m_id}/summary").json()
    assert sum_before["key_points"][0]["source_segment_id"] == seg_a

    # Now perform real delete of seg_a -> 204, seg_a refs cleared, seg_b ref preserved!
    assert client.delete(f"/api/v1/meetings/{m_id}/transcript/{seg_a}").status_code == 204
    sum_after = client.get(f"/api/v1/meetings/{m_id}/summary").json()
    assert sum_after["overview"] == "Overview stays intact."
    assert sum_after["key_points"][0]["text"] == "KP linked to A"
    assert sum_after["key_points"][0]["source_segment_id"] is None
    assert sum_after["key_points"][1]["source_segment_id"] == seg_b
    assert sum_after["decisions"][0]["text"] == "Decision linked to A"
    assert sum_after["decisions"][0]["source_segment_id"] is None


def test_shared_timestamp_formatting_for_short_and_long_meetings(db_and_client):
    _Session, client = db_and_client

    assert format_ms_timestamp(0) == "00:00"
    assert format_ms_timestamp(23500) == "00:23"
    assert format_ms_timestamp(3599000) == "59:59"
    assert format_ms_timestamp(3600000) == "01:00:00"
    assert format_ms_timestamp(3905000) == "01:05:05"

    # Verify >1h timestamp renders as HH:MM:SS in both Markdown and TXT exports
    create = client.post(
        "/api/v1/meetings",
        json={
            "title": "Long Architecture Review",
            "meeting_date": "2026-12-12T10:00:00Z",
            "duration_ms": 3905000,
            "participants": [{"name": "Aditya"}],
        },
    )
    m_id = create.json()["id"]
    p_id = create.json()["participants"][0]["id"]
    client.post(
        f"/api/v1/meetings/{m_id}/transcript",
        json={"participant_id": p_id, "start_ms": 3900000, "end_ms": 3905000, "text": "Hour mark wrap-up."},
    )

    md = client.get(f"/api/v1/meetings/{m_id}/export?format=md").text
    txt = client.get(f"/api/v1/meetings/{m_id}/export?format=txt").text
    assert "01:05:05" in md
    assert "01:05:00" in md
    assert "01:05:05" in txt
    assert "01:05:00" in txt


def test_seed_if_empty_skips_when_meetings_exist(db_and_client, monkeypatch):
    import sys
    from seeds import seed as seed_module

    Session, client = db_and_client
    monkeypatch.setattr(seed_module, "SessionLocal", Session)

    # 1. Empty DB gets seeded
    monkeypatch.setattr(sys, "argv", ["seed.py", "--if-empty"])
    seed_module.main()
    initial = client.get("/api/v1/meetings?limit=20").json()
    assert initial["total"] == 8

    # 2. Delete one seeded meeting, then re-run --if-empty (must NOT recreate deleted record)
    target_id = initial["items"][-1]["id"]
    assert client.delete(f"/api/v1/meetings/{target_id}").status_code == 204
    monkeypatch.setattr(sys, "argv", ["seed.py", "--if-empty"])
    seed_module.main()
    after = client.get("/api/v1/meetings?limit=20").json()
    assert after["total"] == 7
