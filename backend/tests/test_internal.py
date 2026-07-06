"""
Tests for ST3: backend bypass branch and internal user lookup endpoint.

Exercises:
  - GET /api/v1/internal/local-dev/user  (no auth required)
  - get_current_user() local-dev bypass branch in security.py

Tests that create DB rows require Postgres (docker compose run api pytest).
"""

import os
from unittest.mock import patch

import pytest
from jose import jwt
from sqlalchemy import create_engine, text

from app.core.config import Settings, get_settings
from app.db.database import Base, SessionLocal, engine, get_db
from app.main import app
from app.models.tenant import Tenant
from app.models.user import User

TEST_AUTH_SECRET = "test-auth-secret-xyz-123"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ddl_engine():
    url = os.environ.get("MIGRATE_DATABASE_URL")
    return create_engine(url) if url else engine


def _make_local_dev_token(
    sub: str,
    secret: str = TEST_AUTH_SECRET,
    local_dev: bool = True,
    email: str | None = None,
) -> str:
    payload: dict = {"sub": sub, "local_dev": local_dev}
    if email is not None:
        payload["email"] = email
    return jwt.encode(payload, secret, algorithm="HS256")


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def db_session():
    """Real Postgres session; truncates affected tables after each test."""
    ddl = _ddl_engine()
    Base.metadata.create_all(bind=ddl)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
        with ddl.begin() as conn:
            conn.execute(
                text("TRUNCATE items, users, tenants RESTART IDENTITY CASCADE")
            )
        if ddl is not engine:
            ddl.dispose()


@pytest.fixture
def override_db(db_session):
    """Point the app's get_db dependency at the test session."""

    def _get_db_override():
        yield db_session

    app.dependency_overrides[get_db] = _get_db_override
    yield
    app.dependency_overrides.pop(get_db, None)


@pytest.fixture
def settings_on():
    """Override settings: local_dev_auth=True, auth_secret set."""

    def _override():
        return Settings(
            database_url=os.getenv("DATABASE_URL", "sqlite:///./test.db"),
            local_dev_auth=True,
            auth_secret=TEST_AUTH_SECRET,
        )

    app.dependency_overrides[get_settings] = _override
    yield
    app.dependency_overrides.pop(get_settings, None)


@pytest.fixture
def settings_off():
    """Override settings: local_dev_auth=False."""

    def _override():
        return Settings(
            database_url=os.getenv("DATABASE_URL", "sqlite:///./test.db"),
            local_dev_auth=False,
        )

    app.dependency_overrides[get_settings] = _override
    yield
    app.dependency_overrides.pop(get_settings, None)


@pytest.fixture
def active_user(db_session):
    """Seed an active local-dev user with a tenant in the test DB."""
    tenant = Tenant(name="Test Local Dev Tenant")
    db_session.add(tenant)
    db_session.flush()

    user = User(
        email="dev@local.test",
        full_name="Dev User",
        first_name="Dev",
        last_name="User",
        cognito_sub="local_dev_dev@local.test",
        persona="admin",
        tenant_id=tenant.id,
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.fixture
def inactive_user(db_session):
    """Seed an inactive local-dev user with a tenant in the test DB."""
    tenant = Tenant(name="Inactive Dev Tenant")
    db_session.add(tenant)
    db_session.flush()

    user = User(
        email="inactive@local.test",
        full_name="Inactive User",
        first_name="Inactive",
        last_name="User",
        cognito_sub="local_dev_inactive@local.test",
        persona="admin",
        tenant_id=tenant.id,
        is_active=False,
    )
    db_session.add(user)
    db_session.commit()
    return user


# ---------------------------------------------------------------------------
# Internal endpoint: GET /api/v1/internal/local-dev/user
# ---------------------------------------------------------------------------


def test_internal_returns_404_when_flag_off(client, settings_off):
    """AC1: endpoint returns 404 (detail='Not found') when LOCAL_DEV_AUTH=false."""
    resp = client.get("/api/v1/internal/local-dev/user?email=anyone@example.com")
    assert resp.status_code == 404
    # The flag-off 404 must be the handler's specific message, not a routing 404.
    assert resp.json()["detail"] == "Not found"


def test_internal_returns_200_when_flag_on_and_user_exists(
    client, db_session, active_user, override_db, settings_on
):
    """AC2: endpoint returns 200 with full user data when flag on and user exists."""
    resp = client.get(f"/api/v1/internal/local-dev/user?email={active_user.email}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == active_user.email
    assert data["full_name"] == active_user.full_name
    assert data["first_name"] == active_user.first_name
    assert data["last_name"] == active_user.last_name
    assert data["cognito_sub"] == active_user.cognito_sub
    assert data["persona"] == active_user.persona
    assert data["tenant_id"] == active_user.tenant_id
    assert data["is_active"] is True
    assert "id" in data
    assert "uuid" in data


def test_internal_returns_404_when_user_not_found(client, override_db, settings_on):
    """Endpoint returns 404 with 'User not found' when user does not exist."""
    resp = client.get("/api/v1/internal/local-dev/user?email=nobody@local.test")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "User not found"


def test_internal_returns_403_when_user_inactive(
    client, db_session, inactive_user, override_db, settings_on
):
    """Endpoint returns 403 when user exists but is inactive."""
    resp = client.get(f"/api/v1/internal/local-dev/user?email={inactive_user.email}")
    assert resp.status_code == 403
    assert resp.json()["detail"] == "User is inactive"


# ---------------------------------------------------------------------------
# get_current_user() bypass branch
# ---------------------------------------------------------------------------


def test_bypass_accepted_with_valid_local_dev_token(
    client, db_session, active_user, override_db, settings_on
):
    """AC3: valid HS256 local-dev token is accepted when LOCAL_DEV_AUTH=true.

    User has a tenant so the items endpoint returns 200 (not 401 or 403).
    """
    token = _make_local_dev_token(sub=active_user.cognito_sub, email=active_user.email)
    resp = client.get(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200


def test_bypass_rejected_when_flag_off(client, settings_off):
    """AC4: token with local_dev=true is rejected with 401 when flag is off."""
    token = _make_local_dev_token(sub="local_dev_someone@example.com")
    resp = client.get(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


def test_bypass_rejected_when_sub_prefix_wrong(client, settings_on):
    """AC5: token whose sub does not start with 'local_dev_' is rejected with 401."""
    token = _make_local_dev_token(sub="cognito-user-abc123")
    resp = client.get(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


def test_bypass_rejected_with_bad_signature(client, settings_on):
    """Token with local_dev=true but wrong HS256 signature is rejected with 401."""
    token = _make_local_dev_token(
        sub="local_dev_someone@example.com",
        secret="wrong-secret",
    )
    resp = client.get(
        "/api/v1/items",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 401


def test_bypass_logger_error_called_on_bad_signature(client, settings_on):
    """AC6: logger.error is called in the except block when HS256 verify fails."""
    token = _make_local_dev_token(
        sub="local_dev_someone@example.com",
        secret="wrong-secret",
    )
    with patch("app.core.security.logger") as mock_logger:
        resp = client.get(
            "/api/v1/items",
            headers={"Authorization": f"Bearer {token}"},
        )
    assert resp.status_code == 401
    assert mock_logger.error.called
