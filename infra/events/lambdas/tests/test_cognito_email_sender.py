import base64
import os
import sys
from unittest.mock import ANY, MagicMock, patch

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import cognito_email_sender
from cognito_email_sender import handler

_ENV = {
    "EMAIL_FROM": "outreach@dummer.us",
    "SMTP_HOST": "localhost",
    "SMTP_PORT": "1025",
    "KMS_KEY_ARN": "arn:aws:kms:us-west-2:123456789012:key/test-key",
    "EMAIL_PROVIDER": "mailpit",
}

_ENCRYPTED_CODE = base64.b64encode(b"fake-encrypted").decode()
_DECRYPTED_CODE = b"123456"


def _make_event(trigger_source="CustomEmailSender_SignUp", email="user@example.com"):
    return {
        "triggerSource": trigger_source,
        "request": {
            "code": _ENCRYPTED_CODE,
            "userAttributes": {"email": email},
        },
    }


def _smtp_mocks(mock_smtp_cls):
    mock_smtp = MagicMock()
    mock_smtp_cls.return_value.__enter__ = MagicMock(return_value=mock_smtp)
    mock_smtp_cls.return_value.__exit__ = MagicMock(return_value=False)
    return mock_smtp


def test_mailpit_send():
    with (
        patch.dict(os.environ, _ENV),
        patch("smtplib.SMTP") as mock_smtp_cls,
        patch.object(
            cognito_email_sender._sdk_client,
            "decrypt",
            return_value=(_DECRYPTED_CODE, MagicMock()),
        ),
    ):
        mock_smtp = _smtp_mocks(mock_smtp_cls)

        handler(_make_event(), None)

        mock_smtp.sendmail.assert_called_once()
        from_arg, to_arg, msg_str = mock_smtp.sendmail.call_args[0]
        assert from_arg == "outreach@dummer.us"
        assert to_arg == ["user@example.com"]
        assert "123456" in msg_str


def test_sendgrid_missing_key():
    env = {**_ENV, "EMAIL_PROVIDER": "sendgrid", "SENDGRID_API_KEY": ""}
    with (
        patch.dict(os.environ, env),
        patch.object(
            cognito_email_sender._sdk_client,
            "decrypt",
            return_value=(_DECRYPTED_CODE, MagicMock()),
        ),
        pytest.raises(
            RuntimeError,
            match="SendGrid provider selected but SENDGRID_API_KEY is not configured",
        ),
    ):
        handler(_make_event(), None)


@pytest.mark.parametrize(
    "trigger_source,expected_subject",
    [
        ("CustomEmailSender_SignUp", "Verify your email"),
        ("CustomEmailSender_ResendCode", "Verify your email"),
        ("CustomEmailSender_ForgotPassword", "Reset your password"),
        ("CustomEmailSender_AdminCreateUser", "Your temporary password"),
        ("CustomEmailSender_VerifyUserAttribute", "Your confirmation code"),
    ],
)
def test_subject_by_trigger_source(trigger_source, expected_subject):
    with (
        patch.dict(os.environ, _ENV),
        patch("smtplib.SMTP") as mock_smtp_cls,
        patch.object(
            cognito_email_sender._sdk_client,
            "decrypt",
            return_value=(_DECRYPTED_CODE, MagicMock()),
        ),
    ):
        mock_smtp = _smtp_mocks(mock_smtp_cls)

        handler(_make_event(trigger_source=trigger_source), None)

        _, _, msg_str = mock_smtp.sendmail.call_args[0]
        assert f"Subject: {expected_subject}" in msg_str


def test_kms_decrypt_called():
    with (
        patch.dict(os.environ, _ENV),
        patch("smtplib.SMTP") as mock_smtp_cls,
        patch.object(
            cognito_email_sender._sdk_client,
            "decrypt",
            return_value=(_DECRYPTED_CODE, MagicMock()),
        ) as mock_decrypt,
    ):
        _smtp_mocks(mock_smtp_cls)

        handler(_make_event(), None)

        mock_decrypt.assert_called_once_with(
            source=base64.b64decode(_ENCRYPTED_CODE),
            key_provider=ANY,
        )
