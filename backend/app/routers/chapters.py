"""Chapter CRUD endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.chapter import ChapterCreate, ChapterResponse, ChapterUpdate
from app.services import chapter_service

router = APIRouter(prefix="/meetings/{meeting_id}/chapters", tags=["chapters"])


@router.get("", response_model=list[ChapterResponse])
def list_chapters(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> list[ChapterResponse]:
    return chapter_service.list_chapters(db, meeting_id)


@router.post("", response_model=ChapterResponse, status_code=status.HTTP_201_CREATED)
def create_chapter(
    meeting_id: int,
    payload: ChapterCreate,
    db: Session = Depends(get_db),
) -> ChapterResponse:
    return chapter_service.create_chapter(db, meeting_id, payload)


@router.patch("/{chapter_id}", response_model=ChapterResponse)
def update_chapter(
    meeting_id: int,
    chapter_id: int,
    payload: ChapterUpdate,
    db: Session = Depends(get_db),
) -> ChapterResponse:
    return chapter_service.update_chapter(db, meeting_id, chapter_id, payload)


@router.delete("/{chapter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chapter(
    meeting_id: int,
    chapter_id: int,
    db: Session = Depends(get_db),
) -> None:
    chapter_service.delete_chapter(db, meeting_id, chapter_id)
