from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_tenant_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.item import ItemCreate, ItemResponse, ItemUpdate
from app.services import item_service

router = APIRouter(prefix="/api/v1/items", tags=["items"])


@router.post("", response_model=ItemResponse, status_code=201)
def create_item(
    payload: ItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_tenant_user),
) -> ItemResponse:
    return item_service.create_item(db, payload, current_user)


@router.get("", response_model=list[ItemResponse])
def list_items(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_tenant_user),
) -> list[ItemResponse]:
    return item_service.get_items(db, current_user)


@router.get("/{item_uuid}", response_model=ItemResponse)
def get_item(
    item_uuid: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_tenant_user),
) -> ItemResponse:
    item = item_service.get_item(db, item_uuid, current_user)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.patch("/{item_uuid}", response_model=ItemResponse)
def update_item(
    item_uuid: UUID,
    payload: ItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_tenant_user),
) -> ItemResponse:
    item = item_service.get_item(db, item_uuid, current_user)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item_service.update_item(db, item, payload)


@router.delete("/{item_uuid}", status_code=204)
def delete_item(
    item_uuid: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_tenant_user),
) -> None:
    item = item_service.get_item(db, item_uuid, current_user)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    item_service.delete_item(db, item)
