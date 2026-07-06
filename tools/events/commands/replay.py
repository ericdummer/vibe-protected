import sys
from datetime import datetime, timedelta, timezone

import boto3
import click

sys.path.insert(0, "/tools")
from utils import load_stack_config  # noqa: E402


@click.command()
@click.option("--stack", required=True, help="Stack name from config.yaml (e.g. stage)")
@click.option(
    "--minutes", type=int, default=None, help="Replay events from the last N minutes"
)
@click.option(
    "--event-id",
    default=None,
    help="Replay the window around a specific CloudTrail event ID",
)
def replay(stack: str, minutes: int | None, event_id: str | None):
    """Replay archived EventBridge events back through the bus."""
    if not minutes and not event_id:
        raise click.UsageError("Provide either --minutes or --event-id")

    cfg = load_stack_config(stack)
    prefix = cfg["name_prefix"]

    session = boto3.Session(profile_name=cfg["aws_profile"])
    eb = session.client("events", region_name=cfg["region"])

    bus_name = f"{prefix}-events"
    archive_name = f"{prefix}-events-archive"

    # Resolve archive ARN from the bus ARN
    bus_resp = eb.describe_event_bus(Name=bus_name)
    bus_arn = bus_resp["Arn"]
    # Archive ARN follows a predictable pattern
    account_id = bus_arn.split(":")[4]
    region = cfg["region"]
    archive_arn = f"arn:aws:events:{region}:{account_id}:archive/{archive_name}"

    if minutes:
        end = datetime.now(timezone.utc)
        start = end - timedelta(minutes=minutes)
        replay_name = f"cli-replay-{int(end.timestamp())}"
        click.echo(f"Replaying events from the last {minutes} minute(s)...")
    else:
        # Look up the event in CloudTrail to find its timestamp
        ct = session.client("cloudtrail", region_name=cfg["region"])
        click.echo(f"Looking up event {event_id} in CloudTrail...")
        events_resp = ct.lookup_events(
            LookupAttributes=[{"AttributeKey": "EventId", "AttributeValue": event_id}],
            MaxResults=1,
        )
        ct_events = events_resp.get("Events", [])
        if not ct_events:
            click.echo(f"Error: event {event_id} not found in CloudTrail.", err=True)
            sys.exit(1)
        event_time = ct_events[0]["EventTime"]
        # Replay a narrow ±1 minute window around the event
        start = event_time - timedelta(minutes=1)
        end = event_time + timedelta(minutes=1)
        replay_name = f"cli-replay-{event_id[:8]}"
        click.echo(f"Replaying window around {event_time.isoformat()}...")

    response = eb.start_replay(
        ReplayName=replay_name,
        EventSourceArn=archive_arn,
        EventStartTime=start,
        EventEndTime=end,
        Destination={
            "Arn": bus_arn,
        },
    )

    click.echo(f"Replay started: {response['ReplayArn']}")
    click.echo(f"State: {response['State']}")
