"""Chapter ORM model."""

from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Chapter(Base):
    """Represents a timestamped topic section within a meeting."""

    __tablename__ = "chapters"
    __table_args__ = (
        CheckConstraint("start_ms >= 0", name="ck_chapters_start_non_negative"),
        CheckConstraint("end_ms > start_ms", name="ck_chapters_end_after_start"),
        Index("ix_chapters_meeting_start", "meeting_id", "start_ms"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    end_ms: Mapped[int] = mapped_column(Integer, nullable=False)

    meeting = relationship("Meeting", back_populates="chapters")
