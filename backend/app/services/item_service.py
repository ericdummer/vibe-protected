from sqlalchemy.orm import Session

from app.models.item import Item
from app.models.user import User
from app.schemas.item import ItemCreate, ItemUpdate
from app.services.events import emit_item_created


def create_item(db: Session, payload: ItemCreate, owner: User) -> Item:
    item = Item(
        name=payload.name,
        description=payload.description,
        owner_id=owner.id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    emit_item_created(item, owner)
    return item


def get_items(db: Session, owner: User) -> list[Item]:
    return (
        db.query(Item)
        .filter(Item.owner_id == owner.id, Item.deleted_at.is_(None))
        .all()
    )


def get_item(db: Session, item_uuid: str, owner: User) -> Item | None:
    return (
        db.query(Item)
        .filter(Item.uuid == item_uuid, Item.owner_id == owner.id, Item.deleted_at.is_(None))
        .first()
    )


def update_item(db: Session, item: Item, payload: ItemUpdate) -> Item:
    if payload.name is not None:
        item.name = payload.name
    if payload.description is not None:
        item.description = payload.description
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: Item) -> None:
    from datetime import datetime, timezone
    item.deleted_at = datetime.now(timezone.utc)
    db.commit()
