import click

from commands.emit import emit_group
from commands.peek import peek
from commands.replay import replay
from commands.scale_test import scale_test


@click.group()
def cli():
    """Event pipeline testing CLI."""
    pass


cli.add_command(emit_group, name="emit")
cli.add_command(peek)
cli.add_command(replay)
cli.add_command(scale_test)

if __name__ == "__main__":
    cli()
