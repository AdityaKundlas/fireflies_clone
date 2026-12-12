"""Deterministic extractive summary generator (zero fabricated facts)."""

from collections.abc import Sequence

from app.models.transcript_segment import TranscriptSegment

_DECISION_CUES = (
    "agreed",
    "decided",
    "decision",
    "we will",
    "we'll",
    "let's use",
    "let's enforce",
    "let's prioritize",
    "let's keep",
    "let's go with",
    "approved",
    "finalize",
    "finalized",
)


def build_extractive_summary(
    segments: Sequence[TranscriptSegment],
    title: str,
) -> tuple[str, list[dict], list[dict]]:
    """Derive a grounded overview, key points, and decisions solely from transcript lines."""
    if not segments:
        return (
            f"No transcript dialogue recorded yet for '{title}'.",
            [],
            [],
        )

    ordered = sorted(segments, key=lambda s: s.sequence_number)
    speakers = list(dict.fromkeys(seg.participant.name for seg in ordered if seg.participant))
    speaker_label = ", ".join(speakers[:4]) if speakers else "participants"

    first_text = ordered[0].text.strip()
    last_text = ordered[-1].text.strip()
    if len(ordered) == 1:
        overview = f"Extractive summary for '{title}' ({speaker_label}): {first_text}"
    else:
        overview = (
            f"Extractive summary across {len(ordered)} transcript turns with {speaker_label}. "
            f"Opened with: \"{first_text}\" Concluded with: \"{last_text}\""
        )

    # Pick up to 4 evenly spaced substantive turns as key points
    step = max(1, len(ordered) // 4)
    sampled = ordered[::step][:4]
    key_points = [
        {
            "text": seg.text.strip(),
            "source_segment_id": seg.id,
            "timestamp_ms": seg.start_ms,
        }
        for seg in sampled
    ]

    decisions: list[dict] = []
    for seg in ordered:
        lowered = seg.text.lower()
        if any(cue in lowered for cue in _DECISION_CUES):
            decisions.append(
                {
                    "text": seg.text.strip(),
                    "source_segment_id": seg.id,
                    "timestamp_ms": seg.start_ms,
                }
            )
        if len(decisions) >= 4:
            break

    return overview, key_points, decisions
