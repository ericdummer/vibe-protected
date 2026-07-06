import logging
from datetime import datetime, timezone

import boto3

from app.core.config import get_settings
from app.models.item import Item
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.events import (
    AccountCreatedEvent,
    ItemCreatedEvent,
    ItemEventPayload,
    TenantEventPayload,
    UserEventPayload,
)

logger = logging.getLogger(__name__)


def _put_event(detail_type: str, detail: str) -> None:
    settings = get_settings()
    if not settings.emit_events_enabled:
        return
    try:
        client = boto3.client("events", region_name=settings.aws_region)
        client.put_events(
            Entries=[
                {
                    "Source": "app.backend",
                    "DetailType": detail_type,
                    "EventBusName": settings.event_bus_name,
                    "Detail": detail,
                }
            ]
        )
    except Exception:
        logger.error("EventBridge PutEvents failed for %s", detail_type, exc_info=True)


def emit_account_created(user: User, tenant: Tenant) -> None:
    """Emit account.created to EventBridge. Non-fatal — logs ERROR on failure."""
    event = AccountCreatedEvent(
        user=UserEventPayload(
            uuid=user.uuid,
            email=user.email,
            first_name=user.first_name or "",
            last_name=user.last_name or "",
            full_name=user.full_name,
            persona=user.persona,
        ),
        tenant=TenantEventPayload(
            uuid=tenant.uuid,
            name=tenant.name,
        ),
        created_at=datetime.now(timezone.utc),
    )
    _put_event("account.created", event.model_dump_json())


def emit_item_created(item: Item, owner: User) -> None:
    """Emit item.created to EventBridge. Non-fatal — logs ERROR on failure."""
    event = ItemCreatedEvent(
        item=ItemEventPayload(
            uuid=item.uuid,
            name=item.name,
            owner_uuid=owner.uuid,
        ),
        created_at=datetime.now(timezone.utc),
    )
    _put_event("item.created", event.model_dump_json())
