import logging
import time
import uuid

from fastapi import APIRouter, Depends, HTTPException
from jose import jwt

from app.core.config import Settings, get_settings
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.chat import ChatTokenResponse
from app.services import secrets

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/chat", tags=["chat"])


@router.post("/session", response_model=ChatTokenResponse)
async def create_chat_session(
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ChatTokenResponse:
    if not settings.chat_token_signing_key_secret_arn:
        logger.error("chat_token_signing_key_secret_arn not configured")
        raise HTTPException(status_code=500, detail="Chat service not configured")

    signing_key = secrets.get_chat_signing_key()
    now = int(time.time())
    payload = {
        "sub": str(current_user.cognito_sub),
        "jti": str(uuid.uuid4()),
        "iat": now,
        "exp": now + 300,
    }
    token = jwt.encode(payload, signing_key, algorithm="HS256")
    logger.info("Issued chat session token for user %s", current_user.cognito_sub)
    # Do NOT log the token value
    return ChatTokenResponse(token=token)
