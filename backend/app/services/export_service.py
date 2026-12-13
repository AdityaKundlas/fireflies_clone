"""Meeting export service (Markdown and Plain Text)."""

import re
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import TranscriptSegment
from app.services.meeting_service import get_meeting_detail
from app.utils.time_format import format_ms_timestamp


def _slugify(title: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", title.lower()).strip("-")
    return slug[:60] or "meeting-export"


def export_meeting(
    db: Session, meeting_id: int, fmt: Literal["md", "txt"] = "md"
) -> tuple[str, str, str]:
    detail = get_meeting_detail(db, meeting_id)
    segments = db.scalars(
        select(TranscriptSegment)
        .where(TranscriptSegment.meeting_id == meeting_id)
        .options(selectinload(TranscriptSegment.participant))
        .order_by(TranscriptSegment.sequence_number.asc())
    ).all()

    slug = _slugify(detail.title)
    participants_str = ", ".join(p.name for p in detail.participants) or "None"
    date_str = detail.meeting_date.strftime("%Y-%m-%d %H:%M UTC")
    duration_str = format_ms_timestamp(detail.duration_ms)

    if fmt == "md":
        lines: list[str] = [
            f"# {detail.title}",
            "",
            f"- **Date:** {date_str}",
            f"- **Duration:** {duration_str}",
            f"- **Language:** {detail.language or 'English (Global)'}",
            f"- **Participants:** {participants_str}",
            "",
            "## Summary",
            detail.summary.overview if detail.summary and detail.summary.overview else "_No overview recorded._",
            "",
        ]

        if detail.summary and detail.summary.key_points:
            lines.append("### Key Points")
            for kp in detail.summary.key_points:
                ts = f" `[{format_ms_timestamp(kp.timestamp_ms)}]`" if kp.timestamp_ms is not None else ""
                lines.append(f"- {kp.text}{ts}")
            lines.append("")

        if detail.summary and detail.summary.decisions:
            lines.append("### Decisions")
            for dec in detail.summary.decisions:
                ts = f" `[{format_ms_timestamp(dec.timestamp_ms)}]`" if dec.timestamp_ms is not None else ""
                lines.append(f"- {dec.text}{ts}")
            lines.append("")

        if detail.chapters:
            lines.append("## Chapters")
            for ch in detail.chapters:
                lines.append(
                    f"- **[{format_ms_timestamp(ch.start_ms)} – {format_ms_timestamp(ch.end_ms)}] {ch.title}**"
                    + (f": {ch.description}" if ch.description else "")
                )
            lines.append("")

        lines.append("## Action Items")
        if detail.action_items:
            for item in detail.action_items:
                box = "[x]" if item.status == "completed" else "[ ]"
                assignee = f" (@{item.assignee_name})" if item.assignee_name else ""
                due = f" — Due {item.due_date}" if item.due_date else ""
                src = f" `[{format_ms_timestamp(item.source_start_ms)}]`" if item.source_start_ms is not None else ""
                lines.append(f"- {box} {item.description}{assignee}{due}{src}")
        else:
            lines.append("_No action items._")
        lines.append("")

        lines.append("## Transcript")
        for seg in segments:
            speaker = seg.participant.name if seg.participant else "Speaker"
            lines.append(f"**[{format_ms_timestamp(seg.start_ms)}] {speaker}:** {seg.text}")
            lines.append("")

        return "\n".join(lines), "text/markdown; charset=utf-8", f"{slug}.md"

    # Plain text export
    txt_lines: list[str] = [
        detail.title,
        "=" * len(detail.title),
        f"Date: {date_str}",
        f"Duration: {duration_str}",
        f"Language: {detail.language or 'English (Global)'}",
        f"Participants: {participants_str}",
        "",
        "SUMMARY",
        "-------",
        detail.summary.overview if detail.summary and detail.summary.overview else "No overview recorded.",
        "",
    ]

    if detail.summary and detail.summary.key_points:
        txt_lines.append("Key Points:")
        for kp in detail.summary.key_points:
            ts = f" [{format_ms_timestamp(kp.timestamp_ms)}]" if kp.timestamp_ms is not None else ""
            txt_lines.append(f"  * {kp.text}{ts}")
        txt_lines.append("")

    if detail.summary and detail.summary.decisions:
        txt_lines.append("Decisions:")
        for dec in detail.summary.decisions:
            ts = f" [{format_ms_timestamp(dec.timestamp_ms)}]" if dec.timestamp_ms is not None else ""
            txt_lines.append(f"  * {dec.text}{ts}")
        txt_lines.append("")

    if detail.chapters:
        txt_lines.extend(["CHAPTERS", "--------"])
        for ch in detail.chapters:
            txt_lines.append(f"[{format_ms_timestamp(ch.start_ms)} - {format_ms_timestamp(ch.end_ms)}] {ch.title}")
        txt_lines.append("")

    txt_lines.extend(["ACTION ITEMS", "------------"])
    if detail.action_items:
        for item in detail.action_items:
            mark = "[DONE]" if item.status == "completed" else "[OPEN]"
            assignee = f" ({item.assignee_name})" if item.assignee_name else ""
            due = f" Due {item.due_date}" if item.due_date else ""
            txt_lines.append(f"- {mark} {item.description}{assignee}{due}")
    else:
        txt_lines.append("No action items.")
    txt_lines.append("")

    txt_lines.extend(["TRANSCRIPT", "----------"])
    for seg in segments:
        speaker = seg.participant.name if seg.participant else "Speaker"
        txt_lines.append(f"[{format_ms_timestamp(seg.start_ms)}] {speaker}: {seg.text}")

    return "\n".join(txt_lines), "text/plain; charset=utf-8", f"{slug}.txt"
