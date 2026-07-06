import sys
import os
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import json
from slack_notifier import handler, _post_to_slack, _get_webhook_url


def _make_record(detail: dict, message_id: str = "msg-1") -> dict:
    return {
        "messageId": message_id,
        "body": json.dumps({"detail": detail}),
    }


DETAIL = {
    "user": {
        "full_name": "Ada Lovelace",
        "email": "ada@example.com",
        "persona": "Engineer",
    },
    "tenant": {"name": "Acme Corp"},
}

WEBHOOK_URL = "https://hooks.slack.com/test"


def test_get_webhook_url_reads_secret():
    mock_client = MagicMock()
    mock_client.get_secret_value.return_value = {"SecretString": WEBHOOK_URL}

    with (
        patch.dict(
            os.environ,
            {
                "AWS_REGION": "us-west-2",
                "SLACK_WEBHOOK_SECRET_ARN": "arn:aws:secretsmanager:us-west-2:123:secret:webhook",
            },
        ),
        patch("boto3.client", return_value=mock_client),
    ):
        result = _get_webhook_url()

    assert result == WEBHOOK_URL
    mock_client.get_secret_value.assert_called_once_with(
        SecretId="arn:aws:secretsmanager:us-west-2:123:secret:webhook"
    )


def test_post_to_slack_sends_correct_message():
    with (
        patch.dict(os.environ, {"SLACK_CHANNEL": "#new-accounts"}),
        patch("urllib.request.urlopen") as mock_urlopen,
    ):
        _post_to_slack(DETAIL, WEBHOOK_URL)

        mock_urlopen.assert_called_once()
        req = mock_urlopen.call_args[0][0]
        body = json.loads(req.data.decode())
        assert "Ada Lovelace" in body["text"]
        assert "ada@example.com" in body["text"]
        assert "Acme Corp" in body["text"]
        assert "Engineer" in body["text"]
        assert body["channel"] == "#new-accounts"


def test_handler_success_returns_no_failures():
    mock_sm = MagicMock()
    mock_sm.get_secret_value.return_value = {"SecretString": WEBHOOK_URL}

    with (
        patch.dict(
            os.environ,
            {
                "AWS_REGION": "us-west-2",
                "SLACK_WEBHOOK_SECRET_ARN": "arn:aws:secretsmanager:us-west-2:123:secret:webhook",
                "SLACK_CHANNEL": "#new-accounts",
            },
        ),
        patch("boto3.client", return_value=mock_sm),
        patch("urllib.request.urlopen"),
    ):
        result = handler({"Records": [_make_record(DETAIL)]}, None)

    assert result == {"batchItemFailures": []}


def test_handler_http_error_returns_batch_item_failure():
    import urllib.error

    mock_sm = MagicMock()
    mock_sm.get_secret_value.return_value = {"SecretString": WEBHOOK_URL}

    with (
        patch.dict(
            os.environ,
            {
                "AWS_REGION": "us-west-2",
                "SLACK_WEBHOOK_SECRET_ARN": "arn:aws:secretsmanager:us-west-2:123:secret:webhook",
                "SLACK_CHANNEL": "#new-accounts",
            },
        ),
        patch("boto3.client", return_value=mock_sm),
        patch("urllib.request.urlopen", side_effect=urllib.error.URLError("timeout")),
    ):
        result = handler(
            {"Records": [_make_record(DETAIL, message_id="msg-fail")]}, None
        )

    assert result == {"batchItemFailures": [{"itemIdentifier": "msg-fail"}]}
