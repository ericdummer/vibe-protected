import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/internal", tags=["internal"])


class LocalDevUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    uuid: UUID
    email: str
    full_name: str
    first_name: str | None
    last_name: str | None
    cognito_sub: str | None
    persona: str | None
    tenant_id: int | None
    is_active: bool


@router.get("/local-dev/user", response_model=LocalDevUserResponse)
async def get_local_dev_user(
    email: str,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> LocalDevUserResponse:
    """
    Look up a local-dev user by email address.

    Returns 404 (detail: "Not found") when LOCAL_DEV_AUTH is disabled so the
    existence of this endpoint is not revealed in non-dev environments.
    No auth dependency — the flag itself is the gate.
    """
    if not settings.local_dev_auth:
        raise HTTPException(status_code=404, detail="Not found")
    user = db.query(User).filter(User.email == email, User.deleted_at.is_(None)).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="User is inactive")
    return LocalDevUserResponse.model_validate(user)
