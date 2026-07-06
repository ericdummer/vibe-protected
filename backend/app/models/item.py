import uuid6
from sqlalchemy import Column, DateTime, ForeignKey, Identity, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID as PgUUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.database import Base


class Item(Base):
    __tablename__ = "items"

    id = Column(
        Integer, Identity(always=True), primary_key=True, unique=True, nullable=False
    )
    uuid = Column(
        PgUUID(as_uuid=True), unique=True, nullable=False, default=uuid6.uuid7
    )
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    owner = relationship("User")
