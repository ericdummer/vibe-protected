import json
import uuid
from unittest.mock import ANY, MagicMock, patch

from app.services.events import emit_account_created, emit_item_created


def _make_user(**kwargs):
    u = MagicMock()
    u.uuid = kwargs.get("uuid", uuid.uuid4())
    u.email = kwargs.get("email", "jane@example.com")
    u.first_name = kwargs.get("first_name", "Jane")
    u.last_name = kwargs.get("last_name", "Doe")
    u.full_name = kwargs.get("full_name", "Jane Doe")
    u.persona = kwargs.get("persona", "admin")
    return u


def _make_tenant(**kwargs):
    t = MagicMock()
    t.uuid = kwargs.get("uuid", uuid.uuid4())
    t.name = kwargs.get("name", "Acme Corp")
    return t


def _make_item(**kwargs):
    i = MagicMock()
    i.uuid = kwargs.get("uuid", uuid.uuid4())
    i.name = kwargs.get("name", "Widget")
    return i


@patch("app.services.events.boto3.client")
def test_emit_account_created_calls_put_events(mock_boto_client):
    mock_events = MagicMock()
    mock_boto_client.return_value = mock_events

    user = _make_user()
    tenant = _make_tenant()
    emit_account_created(user, tenant)

    mock_boto_client.assert_called_once_with("events", region_name=ANY)
    mock_events.put_events.assert_called_once()

    entry = mock_events.put_events.call_args[1]["Entries"][0]
    assert entry["Source"] == "app.backend"
    assert entry["DetailType"] == "account.created"

    detail = json.loads(entry["Detail"])
    assert detail["schema_version"] == "1"
    assert detail["user"]["email"] == user.email
    assert detail["user"]["persona"] == user.persona
    assert detail["tenant"]["name"] == tenant.name
    assert "created_at" in detail


@patch("app.services.events.boto3.client")
def test_emit_item_created_calls_put_events(mock_boto_client):
    mock_events = MagicMock()
    mock_boto_client.return_value = mock_events

    item = _make_item()
    owner = _make_user()
    emit_item_created(item, owner)

    mock_boto_client.assert_called_once_with("events", region_name=ANY)
    mock_events.put_events.assert_called_once()

    entry = mock_events.put_events.call_args[1]["Entries"][0]
    assert entry["Source"] == "app.backend"
    assert entry["DetailType"] == "item.created"

    detail = json.loads(entry["Detail"])
    assert detail["schema_version"] == "1"
    assert detail["item"]["name"] == item.name
    assert "created_at" in detail


@patch("app.services.events.boto3.client")
def test_emit_account_created_does_not_raise_on_failure(mock_boto_client):
    mock_events = MagicMock()
    mock_events.put_events.side_effect = Exception("EventBridge unavailable")
    mock_boto_client.return_value = mock_events

    emit_account_created(_make_user(), _make_tenant())


@patch("app.services.events.boto3.client")
def test_emit_account_created_skipped_when_disabled(mock_boto_client):
    with patch("app.services.events.get_settings") as mock_settings:
        mock_settings.return_value.emit_events_enabled = False
        emit_account_created(_make_user(), _make_tenant())

    mock_boto_client.assert_not_called()
