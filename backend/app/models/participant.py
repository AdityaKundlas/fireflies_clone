"""Participant ORM model (meeting-scoped speakers and assignees)."""

from sqlalchemy import ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Participant(Base):
    """Represents a meeting-scoped speaker or action item assignee."""

    __tablename__ = "participants"
    __table_args__ = (
        Index("ix_participants_meeting_id", "meeting_id"),
        Index("ix_participants_name", "name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    avatar_color: Mapped[str | None] = mapped_column(String(32), nullable=True)
    role: Mapped[str | None] = mapped_column(String(100), nullable=True)

    meeting = relationship("Meeting", back_populates="participants")
    transcript_segments = relationship(
        "TranscriptSegment",
        back_populates="participant",
        passive_deletes=True,
    )
    assigned_action_items = relationship(
        "ActionItem",
        back_populates="assignee",
        passive_deletes=True,
    )
