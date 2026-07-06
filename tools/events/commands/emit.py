import json
import sys
import uuid
from datetime import datetime, timezone

import boto3
import click
from faker import Faker

sys.path.insert(0, "/tools")
from utils import load_stack_config  # noqa: E402

fake = Faker()

PERSONAS = ["admin", "member"]


@click.group()
def emit_group():
    """Emit a single event with fake data."""
    pass


@emit_group.command("account-created")
@click.option("--stack", required=True, help="Stack name from config.yaml (e.g. stage)")
@click.option(
    "--domain",
    default="dev.test",
    show_default=True,
    help="Email domain for generated user",
)
def account_created(stack: str, domain: str):
    """Fire a single account.created event with randomly generated user data."""
    cfg = load_stack_config(stack)

    first = fake.first_name().lower()
    last = fake.last_name().lower()
    persona = fake.random_element(PERSONAS)

    event_detail = {
        "schema_version": "1",
        "user": {
            "uuid": str(uuid.uuid4()),
            "email": f"{first}.{last}@{domain}",
            "first_name": first.capitalize(),
            "last_name": last.capitalize(),
            "full_name": f"{first.capitalize()} {last.capitalize()}",
            "persona": persona,
        },
        "tenant": {
            "uuid": str(uuid.uuid4()),
            "name": fake.company(),
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    click.echo("Event payload:")
    click.echo(json.dumps(event_detail, indent=2))
    click.echo()

    session = boto3.Session(profile_name=cfg["aws_profile"])
    client = session.client("events", region_name=cfg["region"])
    bus_name = f"{cfg['name_prefix']}-events"

    response = client.put_events(
        Entries=[
            {
                "Source": "app.backend",
                "DetailType": "account.created",
                "EventBusName": bus_name,
                "Detail": json.dumps(event_detail),
            }
        ]
    )

    failed = response.get("FailedEntryCount", 0)
    if failed:
        click.echo(f"Error: {failed} entry failed to publish.", err=True)
        for entry in response.get("Entries", []):
            if "ErrorCode" in entry:
                click.echo(
                    f"  {entry['ErrorCode']}: {entry.get('ErrorMessage')}", err=True
                )
        sys.exit(1)

    click.echo(f"Published to {bus_name}")


@emit_group.command("item-created")
@click.option("--stack", required=True, help="Stack name from config.yaml (e.g. stage)")
def item_created(stack: str):
    """Fire a single item.created event with randomly generated data."""
    cfg = load_stack_config(stack)

    event_detail = {
        "schema_version": "1",
        "item": {
            "uuid": str(uuid.uuid4()),
            "name": fake.bs().title(),
            "owner_uuid": str(uuid.uuid4()),
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    click.echo("Event payload:")
    click.echo(json.dumps(event_detail, indent=2))
    click.echo()

    session = boto3.Session(profile_name=cfg["aws_profile"])
    client = session.client("events", region_name=cfg["region"])
    bus_name = f"{cfg['name_prefix']}-events"

    response = client.put_events(
        Entries=[
            {
                "Source": "app.backend",
                "DetailType": "item.created",
                "EventBusName": bus_name,
                "Detail": json.dumps(event_detail),
            }
        ]
    )

    failed = response.get("FailedEntryCount", 0)
    if failed:
        click.echo(f"Error: {failed} entry failed to publish.", err=True)
        for entry in response.get("Entries", []):
            if "ErrorCode" in entry:
                click.echo(
                    f"  {entry['ErrorCode']}: {entry.get('ErrorMessage')}", err=True
                )
        sys.exit(1)

    click.echo(f"Published to {bus_name}")
