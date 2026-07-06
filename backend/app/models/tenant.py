import uuid6
from sqlalchemy import Column, DateTime, Identity, Integer, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID as PgUUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.database import Base


class Tenant(Base):
    __tablename__ = "tenants"

    id = Column(
        Integer, Identity(always=True), primary_key=True, unique=True, nullable=False
    )
    uuid = Column(
        PgUUID(as_uuid=True), unique=True, nullable=False, default=uuid6.uuid7
    )
    name = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    created_by = Column(String(255), nullable=True)
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
    updated_by = Column(String(255), nullable=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    users = relationship("User", back_populates="tenant")

    __table_args__ = (UniqueConstraint("name", name="uq_tenants_name"),)
