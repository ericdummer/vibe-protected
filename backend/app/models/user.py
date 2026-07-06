import uuid6
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import UUID as PgUUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(
        Integer, Identity(always=True), primary_key=True, unique=True, nullable=False
    )
    uuid = Column(
        PgUUID(as_uuid=True), unique=True, nullable=False, default=uuid6.uuid7
    )
    email = Column(String(255), unique=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    first_name = Column(String(255), nullable=True)
    last_name = Column(String(255), nullable=True)
    cognito_sub = Column(String(255), unique=True, nullable=True)
    persona = Column(String(50), nullable=True)  # admin | member
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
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

    tenant = relationship("Tenant", back_populates="users")

    __table_args__ = (
        Index(
            "idx_active_users_email",
            "email",
            postgresql_where=Column("deleted_at").is_(None),
        ),
        Index(
            "idx_active_users_cognito_sub",
            "cognito_sub",
            postgresql_where=Column("deleted_at").is_(None),
        ),
    )
