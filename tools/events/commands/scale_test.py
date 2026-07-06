import json
import sys
import time
import uuid
from datetime import datetime, timezone

import boto3
import click
from faker import Faker

sys.path.insert(0, "/tools")
from utils import load_stack_config  # noqa: E402

fake = Faker()

PERSONAS = ["admin", "member"]


def _make_event(domain: str) -> dict:
    first = fake.first_name().lower()
    last = fake.last_name().lower()
    return {
        "schema_version": "1",
        "user": {
            "uuid": str(uuid.uuid4()),
            "email": f"{first}.{last}@{domain}",
            "first_name": first.capitalize(),
            "last_name": last.capitalize(),
            "full_name": f"{first.capitalize()} {last.capitalize()}",
            "persona": fake.random_element(PERSONAS),
        },
        "tenant": {
            "uuid": str(uuid.uuid4()),
            "name": fake.company(),
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


@click.command("scale-test")
@click.option("--stack", required=True, help="Stack name from config.yaml (e.g. stage)")
@click.option("--count", default=50, show_default=True, help="Number of events to fire")
@click.option(
    "--domain",
    default="dev.test",
    show_default=True,
    help="Email domain for generated users",
)
def scale_test(stack: str, count: int, domain: str):
    """Burst N account.created events to stress-test the circuit breaker."""
    cfg = load_stack_config(stack)
    bus_name = f"{cfg['name_prefix']}-events"

    session = boto3.Session(profile_name=cfg["aws_profile"])
    eb = session.client("events", region_name=cfg["region"])

    click.echo(f"Firing {count} events to {bus_name}...")
    start = time.monotonic()

    entries = [
        {
            "Source": "app.backend",
            "DetailType": "account.created",
            "EventBusName": bus_name,
            "Detail": json.dumps(_make_event(domain)),
        }
        for _ in range(count)
    ]

    # EventBridge accepts max 10 entries per put_events call
    batch_size = 10
    total_failed = 0
    for i in range(0, len(entries), batch_size):
        batch = entries[i : i + batch_size]
        response = eb.put_events(Entries=batch)
        total_failed += response.get("FailedEntryCount", 0)

    elapsed = time.monotonic() - start
    sent = count - total_failed

    click.echo(f"Sent {sent}/{count} events in {elapsed:.2f}s")
    if total_failed:
        click.echo(f"Warning: {total_failed} events failed to publish.", err=True)
    click.echo(
        "\nRun `events peek --stack "
        + stack
        + "` to watch queue depths and DLQ activity."
    )
