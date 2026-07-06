from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse

router = APIRouter(prefix="/api/v1/demo-user", tags=["demo-user"])


@router.get("", response_model=list[UserResponse])
async def list_demo_users(db: Session = Depends(get_db)):
    return db.query(User).filter(User.deleted_at.is_(None)).all()
