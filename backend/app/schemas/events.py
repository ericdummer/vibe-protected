from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class UserEventPayload(BaseModel):
    uuid: UUID
    email: str
    first_name: str
    last_name: str
    full_name: str
    persona: str  # admin | member


class TenantEventPayload(BaseModel):
    uuid: UUID
    name: str


class AccountCreatedEvent(BaseModel):
    schema_version: str = "1"
    user: UserEventPayload
    tenant: TenantEventPayload
    created_at: datetime


class ItemEventPayload(BaseModel):
    uuid: UUID
    name: str
    owner_uuid: UUID


class ItemCreatedEvent(BaseModel):
    schema_version: str = "1"
    item: ItemEventPayload
    created_at: datetime
