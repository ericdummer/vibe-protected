import json
import sys

import boto3
import click

sys.path.insert(0, "/tools")
from utils import load_stack_config  # noqa: E402


def _queue_depth(sqs, url: str) -> str:
    attrs = sqs.get_queue_attributes(
        QueueUrl=url,
        AttributeNames=[
            "ApproximateNumberOfMessages",
            "ApproximateNumberOfMessagesNotVisible",
        ],
    )["Attributes"]
    visible = attrs.get("ApproximateNumberOfMessages", "?")
    in_flight = attrs.get("ApproximateNumberOfMessagesNotVisible", "?")
    return f"visible={visible}, in-flight={in_flight}"


def _queue_url(sqs, name: str) -> str | None:
    try:
        return sqs.get_queue_url(QueueName=name)["QueueUrl"]
    except sqs.exceptions.QueueDoesNotExist:
        return None


@click.command()
@click.option("--stack", required=True, help="Stack name from config.yaml (e.g. stage)")
@click.option(
    "--peek-debug",
    is_flag=True,
    default=True,
    show_default=True,
    help="Print messages from debug queue",
)
def peek(stack: str, peek_debug: bool):
    """Show message counts across all queues and peek at debug queue contents."""
    cfg = load_stack_config(stack)
    prefix = cfg["name_prefix"]

    session = boto3.Session(profile_name=cfg["aws_profile"])
    sqs = session.client("sqs", region_name=cfg["region"])

    queues = [
        (f"{prefix}-email-queue", "Email queue"),
        (f"{prefix}-email-dlq", "Email DLQ"),
        (f"{prefix}-slack-queue", "Slack queue"),
        (f"{prefix}-slack-dlq", "Slack DLQ"),
        (f"{prefix}-debug-queue", "Debug queue"),
    ]

    click.echo(f"Queue status for stack '{stack}':\n")
    debug_url = None
    for name, label in queues:
        url = _queue_url(sqs, name)
        if url is None:
            click.echo(f"  {label:20s}  NOT FOUND")
            continue
        depth = _queue_depth(sqs, url)
        click.echo(f"  {label:20s}  {depth}")
        if "debug" in name:
            debug_url = url

    if peek_debug and debug_url:
        click.echo("\nDebug queue messages (up to 10):\n")
        response = sqs.receive_message(
            QueueUrl=debug_url,
            MaxNumberOfMessages=10,
            VisibilityTimeout=1,
            WaitTimeSeconds=0,
            AttributeNames=["All"],
        )
        messages = response.get("Messages", [])
        if not messages:
            click.echo("  (no messages)")
        for i, msg in enumerate(messages, 1):
            # EventBridge wraps the detail in a top-level envelope
            try:
                body = json.loads(msg["Body"])
                detail = body.get("detail", body)
                if isinstance(detail, str):
                    detail = json.loads(detail)
                payload = json.dumps(detail, indent=2)
            except (json.JSONDecodeError, KeyError):
                payload = msg["Body"]

            click.echo(f"  --- Message {i} ---")
            click.echo(payload)

            # Reset visibility so the message stays in the queue
            sqs.change_message_visibility(
                QueueUrl=debug_url,
                ReceiptHandle=msg["ReceiptHandle"],
                VisibilityTimeout=0,
            )
