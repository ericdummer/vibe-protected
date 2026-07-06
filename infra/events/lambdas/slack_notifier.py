import json
import logging
import os
import urllib.request

import boto3

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def handler(event, context):
    webhook_url = _get_webhook_url()
    failures = []
    for record in event["Records"]:
        try:
            detail = json.loads(record["body"])["detail"]
            _post_to_slack(detail, webhook_url)
        except Exception:
            logger.error("Failed to post Slack notification", exc_info=True)
            failures.append({"itemIdentifier": record["messageId"]})
    return {"batchItemFailures": failures}


def _get_webhook_url() -> str:
    client = boto3.client("secretsmanager", region_name=os.environ["AWS_REGION"])
    return client.get_secret_value(SecretId=os.environ["SLACK_WEBHOOK_SECRET_ARN"])[
        "SecretString"
    ]


def _post_to_slack(detail: dict, webhook_url: str) -> None:
    user = detail["user"]
    tenant = detail["tenant"]
    text = (
        f"\U0001f389 New account\n"
        f"*{user['full_name']}* ({user['email']})\n"
        f"Company: {tenant['name']}\n"
        f"Persona: {user['persona']}"
    )
    payload = json.dumps(
        {"text": text, "channel": os.environ["SLACK_CHANNEL"]}
    ).encode()
    req = urllib.request.Request(webhook_url, data=payload)
    req.add_header("Content-Type", "application/json")
    urllib.request.urlopen(req)
