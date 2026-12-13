"""Eigene Leistungen für die Direktbuchung (US-39)

Revision ID: c3e7a1f5b9d2
Revises: a9c4e2f7b1d3
Create Date: 2026-12-13
"""

import sqlalchemy as sa
from alembic import op

revision = "c3e7a1f5b9d2"
down_revision = "a9c4e2f7b1d3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "company_settings",
        sa.Column("custom_routine_services", sa.JSON(), nullable=False, server_default="[]"),
    )


def downgrade() -> None:
    op.drop_column("company_settings", "custom_routine_services")
