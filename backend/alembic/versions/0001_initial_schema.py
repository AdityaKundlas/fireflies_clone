"""Initial schema for meetings, participants, transcripts, intelligence, and FTS5.

Revision ID: 0001_initial_schema
Revises: None
Create Date: 2026-12-12
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "meetings",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("meeting_date", sa.DateTime(), nullable=False),
        sa.Column("duration_ms", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("media_url", sa.String(length=500), nullable=True),
        sa.Column("source_type", sa.String(length=20), nullable=False, server_default="manual"),
        sa.Column("language", sa.String(length=64), nullable=True, server_default="English (Global)"),
        sa.Column("seed_key", sa.String(length=100), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint("duration_ms >= 0", name="ck_meetings_duration_non_negative"),
        sa.CheckConstraint(
            "source_type IN ('seeded', 'imported', 'manual')",
            name="ck_meetings_source_type",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("seed_key"),
    )
    op.create_index("ix_meetings_date_id", "meetings", ["meeting_date", "id"])
    op.create_index("ix_meetings_source_type", "meetings", ["source_type"])

    op.create_table(
        "participants",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("avatar_color", sa.String(length=32), nullable=True),
        sa.Column("role", sa.String(length=100), nullable=True),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_participants_meeting_id", "participants", ["meeting_id"])
    op.create_index("ix_participants_name", "participants", ["name"])

    op.create_table(
        "transcript_segments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("participant_id", sa.Integer(), nullable=False),
        sa.Column("start_ms", sa.Integer(), nullable=False),
        sa.Column("end_ms", sa.Integer(), nullable=False),
        sa.Column("sequence_number", sa.Integer(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.CheckConstraint("start_ms >= 0", name="ck_segments_start_non_negative"),
        sa.CheckConstraint("end_ms > start_ms", name="ck_segments_end_after_start"),
        sa.CheckConstraint("sequence_number >= 1", name="ck_segments_sequence_positive"),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["participant_id"], ["participants.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("meeting_id", "sequence_number", name="uq_segments_meeting_seq"),
    )
    op.create_index("ix_transcript_meeting_start", "transcript_segments", ["meeting_id", "start_ms"])

    op.create_table(
        "summaries",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("overview", sa.Text(), nullable=False, server_default=""),
        sa.Column("key_points", sa.JSON(), nullable=False),
        sa.Column("decisions", sa.JSON(), nullable=False),
        sa.Column("generation_method", sa.String(length=20), nullable=False, server_default="manual"),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "generation_method IN ('seeded', 'mock', 'manual', 'LLM')",
            name="ck_summaries_generation_method",
        ),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("meeting_id"),
    )

    op.create_table(
        "action_items",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("assignee_id", sa.Integer(), nullable=True),
        sa.Column("source_segment_id", sa.Integer(), nullable=True),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="pending"),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint("status IN ('pending', 'completed')", name="ck_action_items_status"),
        sa.ForeignKeyConstraint(["assignee_id"], ["participants.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["source_segment_id"], ["transcript_segments.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_action_items_meeting_status", "action_items", ["meeting_id", "status"])

    op.create_table(
        "chapters",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("start_ms", sa.Integer(), nullable=False),
        sa.Column("end_ms", sa.Integer(), nullable=False),
        sa.CheckConstraint("start_ms >= 0", name="ck_chapters_start_non_negative"),
        sa.CheckConstraint("end_ms > start_ms", name="ck_chapters_end_after_start"),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_chapters_meeting_start", "chapters", ["meeting_id", "start_ms"])

    op.create_table(
        "bookmarks",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("meeting_id", sa.Integer(), nullable=False),
        sa.Column("segment_id", sa.Integer(), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["meeting_id"], ["meetings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["segment_id"], ["transcript_segments.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("meeting_id", "segment_id", name="uq_bookmarks_meeting_segment"),
    )
    op.create_index("ix_bookmarks_meeting_id", "bookmarks", ["meeting_id"])

    # External-content FTS5 index + synchronization triggers for transcript segments
    conn = op.get_bind()
    try:
        conn.execute(
            sa.text(
                """
                CREATE VIRTUAL TABLE IF NOT EXISTS transcript_segments_fts USING fts5(
                    text,
                    content='transcript_segments',
                    content_rowid='id',
                    tokenize='unicode61'
                );
                """
            )
        )
        conn.execute(
            sa.text(
                """
                CREATE TRIGGER IF NOT EXISTS trg_transcript_segments_ai
                AFTER INSERT ON transcript_segments BEGIN
                    INSERT INTO transcript_segments_fts(rowid, text)
                    VALUES (new.id, new.text);
                END;
                """
            )
        )
        conn.execute(
            sa.text(
                """
                CREATE TRIGGER IF NOT EXISTS trg_transcript_segments_ad
                AFTER DELETE ON transcript_segments BEGIN
                    INSERT INTO transcript_segments_fts(transcript_segments_fts, rowid, text)
                    VALUES ('delete', old.id, old.text);
                END;
                """
            )
        )
        conn.execute(
            sa.text(
                """
                CREATE TRIGGER IF NOT EXISTS trg_transcript_segments_au
                AFTER UPDATE OF text ON transcript_segments BEGIN
                    INSERT INTO transcript_segments_fts(transcript_segments_fts, rowid, text)
                    VALUES ('delete', old.id, old.text);
                    INSERT INTO transcript_segments_fts(rowid, text)
                    VALUES (new.id, new.text);
                END;
                """
            )
        )
    except Exception:
        # Fallback to parameterized LIKE search if SQLite lacks FTS5
        pass


def downgrade() -> None:
    conn = op.get_bind()
    for stmt in (
        "DROP TRIGGER IF EXISTS trg_transcript_segments_au;",
        "DROP TRIGGER IF EXISTS trg_transcript_segments_ad;",
        "DROP TRIGGER IF EXISTS trg_transcript_segments_ai;",
        "DROP TABLE IF EXISTS transcript_segments_fts;",
    ):
        conn.execute(sa.text(stmt))

    op.drop_index("ix_bookmarks_meeting_id", table_name="bookmarks")
    op.drop_table("bookmarks")
    op.drop_index("ix_chapters_meeting_start", table_name="chapters")
    op.drop_table("chapters")
    op.drop_index("ix_action_items_meeting_status", table_name="action_items")
    op.drop_table("action_items")
    op.drop_table("summaries")
    op.drop_index("ix_transcript_meeting_start", table_name="transcript_segments")
    op.drop_table("transcript_segments")
    op.drop_index("ix_participants_name", table_name="participants")
    op.drop_index("ix_participants_meeting_id", table_name="participants")
    op.drop_table("participants")
    op.drop_index("ix_meetings_source_type", table_name="meetings")
    op.drop_index("ix_meetings_date_id", table_name="meetings")
    op.drop_table("meetings")
