from unittest.mock import MagicMock

from app.core.security import get_current_user
from app.main import app
from app.models.user import User


def _fake_user() -> User:
    user = MagicMock(spec=User)
    user.email = "jane@example.com"
    user.full_name = "Jane Smith"
    user.first_name = "Jane"
    user.last_name = "Smith"
    user.persona = "pm"
    return user


def test_get_me_returns_caller_own_record(client):
    app.dependency_overrides[get_current_user] = lambda: _fake_user()
    try:
        resp = client.get("/api/v1/users/me")
    finally:
        app.dependency_overrides.pop(get_current_user, None)

    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "jane@example.com"
    assert data["full_name"] == "Jane Smith"
    assert data["first_name"] == "Jane"
    assert data["last_name"] == "Smith"
    assert data["persona"] == "pm"


def test_get_me_without_token_returns_401(client):
    resp = client.get("/api/v1/users/me")
    assert resp.status_code == 401


def test_get_me_with_invalid_token_returns_401(client):
    resp = client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer not-a-real-token"},
    )
    assert resp.status_code == 401
