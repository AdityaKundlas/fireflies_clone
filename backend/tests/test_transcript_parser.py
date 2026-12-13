"""Unit tests for transcript parsing and extractive summarization."""

import json

import pytest

from app.core.exceptions import DomainValidationError
from app.models import Participant, TranscriptSegment
from app.utils.extractive_summary import build_extractive_summary
from app.utils.transcript_parser import (
    parse_json_transcript,
    parse_timestamp_to_ms,
    parse_transcript_content,
    parse_txt_transcript,
)


def test_parse_timestamp_to_ms_valid_and_invalid():
    assert parse_timestamp_to_ms("00:00") == 0
    assert parse_timestamp_to_ms("08:42") == 522_000
    assert parse_timestamp_to_ms("01:02:03") == 3_723_000

    for bad in ("invalid", "99", "01:60", "01:00:75", "-1:00"):
        with pytest.raises(DomainValidationError):
            parse_timestamp_to_ms(bad)


def test_parse_txt_transcript_timestamped():
    raw = (
        "[00:00] Aditya: Let's begin the sprint review.\n"
        "[00:15] Rahul: The API integration is ready for testing.\n"
    )
    parsed = parse_txt_transcript(raw)
    assert parsed.estimated_timestamps is False
    assert parsed.participants == ["Aditya", "Rahul"]
    assert len(parsed.segments) == 2
    assert parsed.segments[0].start_ms == 0
    assert parsed.segments[0].end_ms == 15_000
    assert parsed.segments[1].start_ms == 15_000
    assert parsed.segments[1].end_ms > 15_000


def test_parse_txt_transcript_untimestamped_marks_estimated():
    raw = "Aditya: Welcome everyone.\nPriya: Here is the UI status.\n"
    parsed = parse_txt_transcript(raw)
    assert parsed.estimated_timestamps is True
    assert parsed.segments[0].start_ms == 0
    assert parsed.segments[1].start_ms == parsed.segments[0].end_ms


def test_parse_txt_transcript_rejects_invalid_and_out_of_order():
    with pytest.raises(DomainValidationError):
        parse_txt_transcript("   \n  ")

    with pytest.raises(DomainValidationError):
        parse_txt_transcript("Line without speaker colon")

    with pytest.raises(DomainValidationError):
        parse_txt_transcript("[00:20] Aditya: First\n[00:10] Rahul: Out of order")

    with pytest.raises(DomainValidationError):
        parse_txt_transcript("[00:00] Aditya: First\nRahul: Missing timestamp")


def test_parse_json_transcript_valid_and_invalid():
    payload = {
        "title": "Engineering Sprint Planning",
        "participants": ["Aditya", "Rahul"],
        "segments": [
            {"speaker": "Aditya", "start_ms": 0, "end_ms": 5000, "text": "Let's begin."},
            {"speaker": "Rahul", "start_ms": 5000, "end_ms": 12000, "text": "API is ready."},
        ],
    }
    parsed = parse_json_transcript(json.dumps(payload))
    assert parsed.title == "Engineering Sprint Planning"
    assert parsed.duration_ms == 12_000
    assert parsed.estimated_timestamps is False

    for bad_payload in (
        "{not json",
        json.dumps({"segments": []}),
        json.dumps({"segments": [{"speaker": "", "start_ms": 0, "end_ms": 1000, "text": "Hi"}]}),
        json.dumps({"segments": [{"speaker": "A", "start_ms": 5000, "end_ms": 5000, "text": "Hi"}]}),
        json.dumps(
            {
                "segments": [
                    {"speaker": "A", "start_ms": 5000, "end_ms": 8000, "text": "One"},
                    {"speaker": "B", "start_ms": 2000, "end_ms": 4000, "text": "Two"},
                ]
            }
        ),
    ):
        with pytest.raises(DomainValidationError):
            parse_json_transcript(bad_payload)


def test_parse_transcript_content_enforces_size_limit():
    with pytest.raises(DomainValidationError) as exc_info:
        parse_transcript_content("[00:00] Aditya: Too large", "txt", max_bytes=10)
    assert exc_info.value.code == "IMPORT_TOO_LARGE"


def test_extractive_summary_is_grounded():
    p1 = Participant(id=1, meeting_id=1, name="Aditya")
    p2 = Participant(id=2, meeting_id=1, name="Rahul")
    s1 = TranscriptSegment(
        id=10, meeting_id=1, participant_id=1, start_ms=0, end_ms=5000, sequence_number=1,
        text="Let's start the architecture sync."
    )
    s1.participant = p1
    s2 = TranscriptSegment(
        id=11, meeting_id=1, participant_id=2, start_ms=5000, end_ms=12000, sequence_number=2,
        text="We agreed to enforce strict SQLite foreign keys."
    )
    s2.participant = p2

    overview, key_points, decisions = build_extractive_summary([s1, s2], "Architecture Sync")
    assert "Aditya" in overview
    assert len(key_points) == 2
    assert decisions[0]["source_segment_id"] == 11
    assert decisions[0]["timestamp_ms"] == 5000
