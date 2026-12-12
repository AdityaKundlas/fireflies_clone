"""Bookmark CRUD endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.bookmark import BookmarkCreate, BookmarkResponse
from app.services import bookmark_service

router = APIRouter(tags=["bookmarks"])


@router.get("/meetings/{meeting_id}/bookmarks", response_model=list[BookmarkResponse])
def list_bookmarks(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> list[BookmarkResponse]:
    return bookmark_service.list_bookmarks(db, meeting_id)


@router.post(
    "/meetings/{meeting_id}/bookmarks",
    response_model=BookmarkResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_bookmark(
    meeting_id: int,
    payload: BookmarkCreate,
    db: Session = Depends(get_db),
) -> BookmarkResponse:
    return bookmark_service.create_bookmark(db, meeting_id, payload)


@router.delete("/bookmarks/{bookmark_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bookmark(
    bookmark_id: int,
    db: Session = Depends(get_db),
) -> None:
    bookmark_service.delete_bookmark(db, bookmark_id)
