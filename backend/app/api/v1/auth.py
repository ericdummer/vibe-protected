from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.auth import RegisterRequest
from app.schemas.user import UserResponse
from app.services.events import emit_account_created

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=201)
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.cognito_sub == payload.cognito_sub).first():
        raise HTTPException(status_code=409, detail="User already registered")

    if db.query(Tenant).filter(Tenant.name == payload.company_name).first():
        raise HTTPException(
            status_code=409, detail="A workspace with this company name already exists."
        )

    tenant = Tenant(
        name=payload.company_name,
        created_by="self_registration",
        updated_by="self_registration",
    )
    db.add(tenant)
    db.flush()

    user = User(
        email=payload.email,
        cognito_sub=payload.cognito_sub,
        first_name=payload.first_name,
        last_name=payload.last_name,
        full_name=f"{payload.first_name} {payload.last_name}",
        persona="admin",
        tenant_id=tenant.id,
        is_active=True,
        created_by="self_registration",
        updated_by="self_registration",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    emit_account_created(user, tenant)
    return user
