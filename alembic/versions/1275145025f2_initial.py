"""initial

Revision ID: 1275145025f2
Revises:
Create Date: 2026-04-28 19:15:50.027453

"""

from typing import Sequence, Union


# revision identifiers, used by Alembic.
revision: str = "1275145025f2"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
