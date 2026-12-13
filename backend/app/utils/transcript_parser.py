"""Transcript parsing utilities for TXT and JSON import formats."""

from dataclasses import dataclass
import json
import re

from app.core.exceptions import DomainValidationError

_TIMESTAMP_LINE_RE = re.compile(
    r"^\s*\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s+([^:\n]{1,120}):\s*(.+?)\s*$"
)
_SPEAKER_ONLY_RE = re.compile(r"^\s*([^:\[\]\n]{1,120}):\s*(.+?)\s*$")
_EQ_UNDERLINE_RE = re.compile(r"^=+$")
_DASH_UNDERLINE_RE = re.compile(r"^-{3,}$")


@dataclass(frozen=True)
class ParsedSegment:
    speaker: str
    start_ms: int
    end_ms: int
    text: str


@dataclass(frozen=True)
class ParsedTranscript:
    title: str | None
    language: str | None
    duration_ms: int
    estimated_timestamps: bool
    participants: list[str]
    segments: list[ParsedSegment]


def parse_timestamp_to_ms(raw: str) -> int:
    """Parse MM:SS or HH:MM:SS into integer milliseconds."""
    parts = raw.strip().split(":")
    if len(parts) not in (2, 3):
        raise DomainValidationError(
            f"Invalid timestamp '{raw}'. Expected MM:SS or HH:MM:SS.",
            code="INVALID_TIMESTAMP",
        )
    try:
        nums = [int(part) for part in parts]
    except ValueError as exc:
        raise DomainValidationError(
            f"Invalid numeric timestamp '{raw}'.",
            code="INVALID_TIMESTAMP",
        ) from exc

    if len(nums) == 2:
        minutes, seconds = nums
        hours = 0
    else:
        hours, minutes, seconds = nums

    if hours < 0 or not (0 <= minutes < 60) or not (0 <= seconds < 60):
        raise DomainValidationError(
            f"Timestamp values out of range in '{raw}'.",
            code="INVALID_TIMESTAMP",
        )
    return ((hours * 3600) + (minutes * 60) + seconds) * 1000


def _estimate_duration_ms(text: str) -> int:
    words = len(text.split())
    return max(3000, words * 450)


def _dedupe_participants(segments: list[ParsedSegment], extra: list[str] | None = None) -> list[str]:
    seen: dict[str, None] = {}
    for seg in segments:
        seen.setdefault(seg.speaker, None)
    for name in extra or []:
        cleaned = name.strip()
        if cleaned:
            seen.setdefault(cleaned, None)
    return list(seen.keys())


def parse_json_transcript(raw_text: str) -> ParsedTranscript:
    """Parse and validate normalized JSON transcript payload."""
    try:
        payload = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise DomainValidationError(
            f"Malformed JSON transcript: {exc.msg}.",
            code="INVALID_JSON",
        ) from exc

    if not isinstance(payload, dict):
        raise DomainValidationError(
            "JSON transcript root must be an object.",
            code="INVALID_JSON",
        )

    raw_segments = payload.get("segments")
    if not isinstance(raw_segments, list) or not raw_segments:
        raise DomainValidationError(
            "JSON transcript must contain a non-empty 'segments' array.",
            code="EMPTY_TRANSCRIPT",
        )

    segments: list[ParsedSegment] = []
    prev_start = -1
    for idx, entry in enumerate(raw_segments, start=1):
        if not isinstance(entry, dict):
            raise DomainValidationError(
                f"Segment #{idx} must be a JSON object.",
                code="INVALID_SEGMENT",
            )
        speaker = str(entry.get("speaker", "")).strip()
        text = str(entry.get("text", "")).strip()
        if not speaker:
            raise DomainValidationError(
                f"Segment #{idx} is missing a non-empty 'speaker'.",
                code="INVALID_SPEAKER",
            )
        if not text:
            raise DomainValidationError(
                f"Segment #{idx} has empty dialogue text.",
                code="EMPTY_SEGMENT_TEXT",
            )
        start_ms = entry.get("start_ms")
        end_ms = entry.get("end_ms")
        if not isinstance(start_ms, int) or isinstance(start_ms, bool) or start_ms < 0:
            raise DomainValidationError(
                f"Segment #{idx} has invalid 'start_ms'.",
                code="INVALID_TIMESTAMP",
            )
        if not isinstance(end_ms, int) or isinstance(end_ms, bool) or end_ms <= start_ms:
            raise DomainValidationError(
                f"Segment #{idx} must have integer 'end_ms' > 'start_ms'.",
                code="INVALID_TIMESTAMP",
            )
        if start_ms < prev_start:
            raise DomainValidationError(
                f"Segment #{idx} timestamps are out of order.",
                code="TIMESTAMP_OUT_OF_ORDER",
            )
        prev_start = start_ms
        segments.append(
            ParsedSegment(speaker=speaker, start_ms=start_ms, end_ms=end_ms, text=text)
        )

    extra_participants = payload.get("participants")
    if extra_participants is not None and not isinstance(extra_participants, list):
        raise DomainValidationError(
            "'participants' must be an array of speaker names if provided.",
            code="INVALID_PARTICIPANTS",
        )

    duration_ms = max(seg.end_ms for seg in segments)
    title = str(payload["title"]).strip() if payload.get("title") else None
    language = str(payload["language"]).strip() if payload.get("language") else None

    return ParsedTranscript(
        title=title or None,
        language=language or None,
        duration_ms=duration_ms,
        estimated_timestamps=False,
        participants=_dedupe_participants(
            segments, [str(p) for p in (extra_participants or [])]
        ),
        segments=segments,
    )


def _extract_exported_txt_section(
    lines: list[str],
) -> tuple[str | None, str | None, list[str]]:
    """Extract metadata and dialogue lines when parsing an exported Fireflies TXT report."""
    for idx in range(len(lines) - 1):
        if lines[idx].strip().upper() == "TRANSCRIPT" and _DASH_UNDERLINE_RE.match(lines[idx + 1]):
            header_lines = lines[:idx]
            body_lines = lines[idx + 2 :]
            if not body_lines:
                raise DomainValidationError(
                    "Exported transcript contains no dialogue lines after TRANSCRIPT header.",
                    code="EMPTY_TRANSCRIPT",
                )
            extracted_title: str | None = None
            if len(header_lines) >= 2 and _EQ_UNDERLINE_RE.match(header_lines[1]):
                candidate = header_lines[0].strip()
                if candidate:
                    extracted_title = candidate
            extracted_language: str | None = None
            for hline in header_lines:
                if hline.lower().startswith("language:"):
                    val = hline.split(":", 1)[1].strip()
                    if val:
                        extracted_language = val
                    break
            return extracted_title, extracted_language, body_lines
    return None, None, lines


def parse_txt_transcript(raw_text: str) -> ParsedTranscript:
    """Parse plain-text transcripts, including exported Fireflies TXT reports."""
    cleaned_text = raw_text.lstrip("\ufeff")
    raw_lines = [line.strip() for line in cleaned_text.splitlines() if line.strip()]
    if not raw_lines:
        raise DomainValidationError(
            "Transcript content cannot be empty.",
            code="EMPTY_TRANSCRIPT",
        )

    extracted_title, extracted_language, lines = _extract_exported_txt_section(raw_lines)

    timestamped_entries: list[tuple[int, str, str]] = []
    untimestamped_entries: list[tuple[str, str]] = []

    for idx, line in enumerate(lines, start=1):
        ts_match = _TIMESTAMP_LINE_RE.match(line)
        if ts_match:
            if untimestamped_entries:
                raise DomainValidationError(
                    f"Line {idx} mixes timestamped and untimestamped formats.",
                    code="MIXED_TRANSCRIPT_FORMAT",
                )
            ms = parse_timestamp_to_ms(ts_match.group(1))
            speaker = ts_match.group(2).strip()
            text = ts_match.group(3).strip()
            if not text:
                raise DomainValidationError(
                    f"Line {idx} has empty dialogue text.",
                    code="EMPTY_SEGMENT_TEXT",
                )
            timestamped_entries.append((ms, speaker, text))
            continue

        sp_match = _SPEAKER_ONLY_RE.match(line)
        if sp_match:
            if timestamped_entries:
                raise DomainValidationError(
                    f"Line {idx} is missing a timestamp in a timestamped transcript.",
                    code="MIXED_TRANSCRIPT_FORMAT",
                )
            speaker = sp_match.group(1).strip()
            text = sp_match.group(2).strip()
            if not text:
                raise DomainValidationError(
                    f"Line {idx} has empty dialogue text.",
                    code="EMPTY_SEGMENT_TEXT",
                )
            untimestamped_entries.append((speaker, text))
            continue

        raise DomainValidationError(
            f"Line {idx} does not match '[MM:SS] Speaker: Text' or 'Speaker: Text'.",
            code="INVALID_TRANSCRIPT_LINE",
        )

    segments: list[ParsedSegment] = []
    if timestamped_entries:
        for i, (start_ms, speaker, text) in enumerate(timestamped_entries):
            if i > 0 and start_ms < timestamped_entries[i - 1][0]:
                raise DomainValidationError(
                    f"Line {i + 1} timestamp precedes the previous segment.",
                    code="TIMESTAMP_OUT_OF_ORDER",
                )
            if i + 1 < len(timestamped_entries):
                next_start = timestamped_entries[i + 1][0]
                end_ms = next_start if next_start > start_ms else start_ms + _estimate_duration_ms(text)
            else:
                end_ms = start_ms + _estimate_duration_ms(text)
            segments.append(
                ParsedSegment(speaker=speaker, start_ms=start_ms, end_ms=end_ms, text=text)
            )
        estimated = False
    else:
        cursor_ms = 0
        for speaker, text in untimestamped_entries:
            seg_duration = _estimate_duration_ms(text)
            segments.append(
                ParsedSegment(
                    speaker=speaker,
                    start_ms=cursor_ms,
                    end_ms=cursor_ms + seg_duration,
                    text=text,
                )
            )
            cursor_ms += seg_duration
        estimated = True

    return ParsedTranscript(
        title=extracted_title,
        language=extracted_language,
        duration_ms=max(seg.end_ms for seg in segments),
        estimated_timestamps=estimated,
        participants=_dedupe_participants(segments),
        segments=segments,
    )


def parse_transcript_content(content: str, fmt: str, max_bytes: int) -> ParsedTranscript:
    """Validate payload size and dispatch to TXT or JSON parser."""
    if len(content.encode("utf-8")) > max_bytes:
        raise DomainValidationError(
            f"Transcript exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.",
            code="IMPORT_TOO_LARGE",
        )

    normalized = fmt.lower().strip()
    if normalized == "json":
        return parse_json_transcript(content)
    if normalized == "txt":
        return parse_txt_transcript(content)
    raise DomainValidationError(
        f"Unsupported transcript format '{fmt}'. Supported formats: txt, json.",
        code="UNSUPPORTED_FORMAT",
    )
