"""Bookmark ORM model."""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, Integer, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.meeting import utcnow


class Bookmark(Base):
    """Represents a timestamp-linked bookmark referencing a transcript segment."""

    __tablename__ = "bookmarks"
    __table_args__ = (
        UniqueConstraint("meeting_id", "segment_id", name="uq_bookmarks_meeting_segment"),
        Index("ix_bookmarks_meeting_id", "meeting_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False
    )
    segment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("transcript_segments.id", ondelete="CASCADE"), nullable=False
    )
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utcnow)

    meeting = relationship("Meeting", back_populates="bookmarks")
    segment = relationship("TranscriptSegment", back_populates="bookmarks")
