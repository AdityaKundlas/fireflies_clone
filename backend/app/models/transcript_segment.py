"""TranscriptSegment ORM model."""

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TranscriptSegment(Base):
    """Represents a single speaker turn within a meeting transcript."""

    __tablename__ = "transcript_segments"
    __table_args__ = (
        CheckConstraint("start_ms >= 0", name="ck_segments_start_non_negative"),
        CheckConstraint("end_ms > start_ms", name="ck_segments_end_after_start"),
        CheckConstraint("sequence_number >= 1", name="ck_segments_sequence_positive"),
        UniqueConstraint("meeting_id", "sequence_number", name="uq_segments_meeting_seq"),
        Index("ix_transcript_meeting_start", "meeting_id", "start_ms"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False
    )
    participant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("participants.id", ondelete="CASCADE"), nullable=False
    )
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    end_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    sequence_number: Mapped[int] = mapped_column(Integer, nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)

    meeting = relationship("Meeting", back_populates="transcript_segments")
    participant = relationship("Participant", back_populates="transcript_segments")
    action_items = relationship(
        "ActionItem",
        back_populates="source_segment",
        passive_deletes=True,
    )
    bookmarks = relationship(
        "Bookmark",
        back_populates="segment",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
