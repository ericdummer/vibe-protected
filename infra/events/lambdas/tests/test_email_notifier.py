import sys
import os
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import json
from email_notifier import handler, send_welcome_email


def _make_record(detail: dict, message_id: str = "msg-1") -> dict:
    return {
        "messageId": message_id,
        "body": json.dumps({"detail": detail}),
    }


DETAIL = {
    "user": {
        "first_name": "Ada",
        "last_name": "Lovelace",
        "email": "ada@example.com",
    }
}


def test_send_welcome_email_calls_sendmail():
    with (
        patch.dict(
            os.environ,
            {
                "EMAIL_FROM": "outreach@dummer.us",
                "SMTP_HOST": "localhost",
                "SMTP_PORT": "1025",
            },
        ),
        patch("smtplib.SMTP") as mock_smtp_cls,
    ):
        mock_smtp = MagicMock()
        mock_smtp_cls.return_value.__enter__ = MagicMock(return_value=mock_smtp)
        mock_smtp_cls.return_value.__exit__ = MagicMock(return_value=False)

        send_welcome_email(DETAIL["user"])

        mock_smtp.sendmail.assert_called_once()
        from_arg, to_arg, msg_str = mock_smtp.sendmail.call_args[0]
        assert from_arg == "outreach@dummer.us"
        assert to_arg == ["ada@example.com"]
        assert "Ada" in msg_str


def test_handler_success_returns_no_failures():
    with (
        patch.dict(
            os.environ,
            {
                "EMAIL_FROM": "outreach@dummer.us",
                "SMTP_HOST": "localhost",
                "SMTP_PORT": "1025",
            },
        ),
        patch("smtplib.SMTP") as mock_smtp_cls,
    ):
        mock_smtp = MagicMock()
        mock_smtp_cls.return_value.__enter__ = MagicMock(return_value=mock_smtp)
        mock_smtp_cls.return_value.__exit__ = MagicMock(return_value=False)

        result = handler({"Records": [_make_record(DETAIL)]}, None)

        assert result == {"batchItemFailures": []}


def test_handler_smtp_error_returns_batch_item_failure():
    with (
        patch.dict(
            os.environ,
            {
                "EMAIL_FROM": "outreach@dummer.us",
                "SMTP_HOST": "localhost",
                "SMTP_PORT": "1025",
            },
        ),
        patch("smtplib.SMTP", side_effect=OSError("connection refused")),
    ):
        result = handler(
            {"Records": [_make_record(DETAIL, message_id="msg-fail")]}, None
        )

        assert result == {"batchItemFailures": [{"itemIdentifier": "msg-fail"}]}


def test_handler_malformed_record_returns_batch_item_failure():
    bad_record = {"messageId": "msg-bad", "body": "not json"}
    result = handler({"Records": [bad_record]}, None)
    assert result == {"batchItemFailures": [{"itemIdentifier": "msg-bad"}]}
