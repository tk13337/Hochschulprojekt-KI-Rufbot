"""Markierungen an Gesprächen, Terminanfragen und Rückrufwünschen (US-37)

Revision ID: a9c4e2f7b1d3
Revises: b8d2f4a6c1e9
Create Date: 2026-12-12
"""

import sqlalchemy as sa
from alembic import op

revision = "a9c4e2f7b1d3"
down_revision = "b8d2f4a6c1e9"
branch_labels = None
depends_on = None

TABLES = ("conversations", "appointment_requests", "callback_requests")


def upgrade() -> None:
    for table in TABLES:
        op.add_column(table, sa.Column("marker", sa.String(length=32), nullable=True))
        op.create_index(f"ix_{table}_marker", table, ["marker"])


def downgrade() -> None:
    for table in TABLES:
        op.drop_index(f"ix_{table}_marker", table_name=table)
        op.drop_column(table, "marker")
