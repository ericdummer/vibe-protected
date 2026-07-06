import sys
from pathlib import Path

import click
import yaml

CONFIG_PATH = Path(__file__).parent / "config.yaml"


def load_stack_config(stack: str) -> dict:
    with open(CONFIG_PATH) as f:
        config = yaml.safe_load(f)
    stacks = config.get("stacks", {})
    if stack not in stacks:
        click.echo(
            f"Error: stack '{stack}' not found in config.yaml. Available: {list(stacks)}",
            err=True,
        )
        sys.exit(1)
    return stacks[stack]
