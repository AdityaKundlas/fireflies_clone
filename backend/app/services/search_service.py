"""Global transcript search service using SQLite FTS5 with parameterized LIKE fallback."""

import re

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.models import Meeting, Participant, TranscriptSegment
from app.schemas.search import GlobalSearchResponse, GlobalSearchResultItem

_TOKEN_RE = re.compile(r"[0-9A-Za-z_]+")


def build_safe_fts_query(raw_query: str) -> str | None:
    """Convert arbitrary user input into safe quoted FTS5 prefix tokens."""
    tokens = _TOKEN_RE.findall(raw_query.strip())
    if not tokens:
        return None
    return " ".join(f'"{tok}"*' for tok in tokens[:12])


def _is_fts5_available(db: Session) -> bool:
    row = db.execute(
        text(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='transcript_segments_fts'"
        )
    ).first()
    return row is not None


def _like_search(
    db: Session, query: str, limit: int
) -> GlobalSearchResponse:
    pattern = f"%{query.strip()}%"
    rows = db.execute(
        select(
            TranscriptSegment.meeting_id,
            Meeting.title,
            Meeting.meeting_date,
            TranscriptSegment.id,
            Participant.name,
            Participant.avatar_color,
            TranscriptSegment.start_ms,
            TranscriptSegment.text,
        )
        .join(Meeting, Meeting.id == TranscriptSegment.meeting_id)
        .join(Participant, Participant.id == TranscriptSegment.participant_id)
        .where(TranscriptSegment.text.ilike(pattern))
        .order_by(Meeting.meeting_date.desc(), TranscriptSegment.start_ms.asc())
        .limit(limit)
    ).all()

    results = [
        GlobalSearchResultItem(
            meeting_id=row[0],
            meeting_title=row[1],
            meeting_date=row[2],
            segment_id=row[3],
            speaker_name=row[4],
            speaker_avatar_color=row[5],
            start_ms=row[6],
            text=row[7],
            rank=0.0,
        )
        for row in rows
    ]
    return GlobalSearchResponse(
        query=query,
        engine="like",
        results=results,
        total=len(results),
    )


def search_transcripts(
    db: Session,
    *,
    query: str,
    limit: int = 30,
    force_like: bool = False,
) -> GlobalSearchResponse:
    cleaned = query.strip()
    if not cleaned:
        return GlobalSearchResponse(query="", engine="fts5", results=[], total=0)

    fts_expr = build_safe_fts_query(cleaned)
    if force_like or not fts_expr or not _is_fts5_available(db):
        return _like_search(db, cleaned, limit)

    try:
        rows = db.execute(
            text(
                """
                SELECT
                    ts.meeting_id,
                    m.title AS meeting_title,
                    m.meeting_date,
                    ts.id AS segment_id,
                    p.name AS speaker_name,
                    p.avatar_color AS speaker_avatar_color,
                    ts.start_ms,
                    ts.text,
                    bm25(transcript_segments_fts) AS rank
                FROM transcript_segments_fts
                JOIN transcript_segments ts ON ts.id = transcript_segments_fts.rowid
                JOIN meetings m ON m.id = ts.meeting_id
                JOIN participants p ON p.id = ts.participant_id
                WHERE transcript_segments_fts MATCH :fts_query
                ORDER BY rank ASC, m.meeting_date DESC, ts.start_ms ASC
                LIMIT :limit
                """
            ),
            {"fts_query": fts_expr, "limit": limit},
        ).all()

        results = [
            GlobalSearchResultItem(
                meeting_id=row[0],
                meeting_title=row[1],
                meeting_date=row[2],
                segment_id=row[3],
                speaker_name=row[4],
                speaker_avatar_color=row[5],
                start_ms=row[6],
                text=row[7],
                rank=float(row[8]) if row[8] is not None else 0.0,
            )
            for row in rows
        ]
        return GlobalSearchResponse(
            query=cleaned,
            engine="fts5",
            results=results,
            total=len(results),
        )
    except Exception:
        # Fallback cleanly to parameterized LIKE if FTS5 rejects an edge-case token
        return _like_search(db, cleaned, limit)
