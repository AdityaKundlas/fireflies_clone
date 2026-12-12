"""Action item CRUD endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.action_item import ActionItemCreate, ActionItemResponse, ActionItemUpdate
from app.services import action_item_service

router = APIRouter(tags=["action-items"])


@router.get("/meetings/{meeting_id}/action-items", response_model=list[ActionItemResponse])
def list_action_items(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> list[ActionItemResponse]:
    return action_item_service.list_action_items(db, meeting_id)


@router.post(
    "/meetings/{meeting_id}/action-items",
    response_model=ActionItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_action_item(
    meeting_id: int,
    payload: ActionItemCreate,
    db: Session = Depends(get_db),
) -> ActionItemResponse:
    return action_item_service.create_action_item(db, meeting_id, payload)


@router.patch("/action-items/{action_item_id}", response_model=ActionItemResponse)
def update_action_item(
    action_item_id: int,
    payload: ActionItemUpdate,
    db: Session = Depends(get_db),
) -> ActionItemResponse:
    return action_item_service.update_action_item(db, action_item_id, payload)


@router.delete("/action-items/{action_item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_action_item(
    action_item_id: int,
    db: Session = Depends(get_db),
) -> None:
    action_item_service.delete_action_item(db, action_item_id)
