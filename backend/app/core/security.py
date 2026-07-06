import logging

import httpx
from fastapi import Depends, HTTPException, Request
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.database import get_db
from app.models.user import User

_jwks_cache: dict | None = None

logger = logging.getLogger(__name__)


def _get_jwks(url: str) -> dict:
    global _jwks_cache
    if _jwks_cache is None:
        response = httpx.get(url, timeout=5.0)
        response.raise_for_status()
        _jwks_cache = response.json()
    return _jwks_cache


async def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> User:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = auth_header[7:]

    # Peek at claims without verifying the signature.
    try:
        unverified_claims = jwt.get_unverified_claims(token)
    except JWTError as exc:
        logger.error("Token claims parse failed: %s", exc)
        raise HTTPException(status_code=401, detail="Invalid token")

    # Tokens with local_dev=true are ONLY valid when the flag is on.
    # Rejecting early avoids falling through to the JWKS path (which returns 503
    # in envs without Cognito configured).
    if unverified_claims.get("local_dev") and not settings.local_dev_auth:
        logger.error("Token with local_dev=true rejected: LOCAL_DEV_AUTH is disabled")
        raise HTTPException(status_code=401, detail="Local dev auth is disabled")

    # Local-dev bypass branch — only active when LOCAL_DEV_AUTH=true.
    if settings.local_dev_auth and unverified_claims.get("local_dev"):
        if not settings.auth_secret:
            logger.error("LOCAL_DEV_AUTH is enabled but AUTH_SECRET is not configured")
            raise HTTPException(status_code=503, detail="AUTH_SECRET not configured")
        try:
            payload = jwt.decode(token, settings.auth_secret, algorithms=["HS256"])
        except JWTError as exc:
            logger.error("Local-dev token verification failed: %s", exc)
            raise HTTPException(status_code=401, detail="Invalid local dev token")
        sub = payload.get("sub")
        email = payload.get("email")
        if not sub or not sub.startswith("local_dev_"):
            logger.error("Local-dev token has invalid sub claim: %s", sub)
            raise HTTPException(status_code=401, detail="Invalid local dev sub claim")
        if not email:
            logger.error("Local-dev token missing email claim")
            raise HTTPException(
                status_code=401, detail="Invalid local dev token: missing email"
            )
        user = (
            db.query(User)
            .filter(User.email == email, User.deleted_at.is_(None))
            .first()
        )
        if user is None:
            raise HTTPException(
                status_code=401,
                detail="Local dev user not found — run seed script",
            )
        return user

    # --- E2E bypass fast-path (Playwright only) ---
    # Check unverified claims first so Cognito RS256 tokens (no token_type claim)
    # fall through to the JWKS path unchanged when the bypass flag is on.
    if (
        settings.nextauth_test_bypass
        and unverified_claims.get("token_type") == "bypass"
    ):
        try:
            payload = jwt.decode(
                token,
                settings.nextauth_bypass_secret,
                algorithms=["HS256"],
            )
        except JWTError as exc:
            logger.error("E2E bypass token validation failed: %s", exc)
            raise HTTPException(status_code=401, detail="Invalid bypass token")

        if payload.get("token_type") != "bypass":
            logger.error("E2E bypass token missing token_type claim")
            raise HTTPException(status_code=401, detail="Invalid bypass token")

        sub = payload.get("sub")
        if not sub:
            logger.error("E2E bypass token missing sub claim")
            raise HTTPException(status_code=401, detail="Invalid bypass token")

        user = (
            db.query(User)
            .filter(User.cognito_sub == sub, User.deleted_at.is_(None))
            .first()
        )
        if user is None:
            logger.error("E2E bypass: no user found for sub=%s", sub)
            raise HTTPException(status_code=401, detail="User not found")
        return user
    # --- end E2E bypass fast-path ---

    # Normal Cognito RS256 path (unchanged).
    jwks_url = settings.cognito_jwks_url
    if not jwks_url:
        raise HTTPException(status_code=503, detail="Auth not configured")

    try:
        unverified_header = jwt.get_unverified_header(token)
    except JWTError as exc:
        logger.error("Token header parse failed: %s", exc)
        raise HTTPException(status_code=401, detail="Invalid token")

    jwks = _get_jwks(jwks_url)
    key = next(
        (k for k in jwks["keys"] if k["kid"] == unverified_header.get("kid")),
        None,
    )
    if key is None:
        raise HTTPException(status_code=401, detail="Unknown signing key")

    try:
        payload = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
    except JWTError as exc:
        logger.error("RS256 token verification failed: %s", exc)
        raise HTTPException(status_code=401, detail=str(exc))

    sub = payload.get("sub")
    if not sub:
        raise HTTPException(status_code=401, detail="Token missing sub claim")

    user = (
        db.query(User)
        .filter(User.cognito_sub == sub, User.deleted_at.is_(None))
        .first()
    )
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user
