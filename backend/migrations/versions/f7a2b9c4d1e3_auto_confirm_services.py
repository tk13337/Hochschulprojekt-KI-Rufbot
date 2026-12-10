"""Direkt buchbare Routineleistungen (Einstellung der Werkstatt)

Revision ID: f7a2b9c4d1e3
Revises: e5f9a3c2d8b1
Create Date: 2026-12-10
"""

import sqlalchemy as sa
from alembic import op

revision = "f7a2b9c4d1e3"
down_revision = "e5f9a3c2d8b1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "company_settings",
        sa.Column(
            "auto_confirm_services",
            sa.JSON(),
            nullable=False,
            server_default='["reifenwechsel", "oelwechsel"]',
        ),
    )


def downgrade() -> None:
    op.drop_column("company_settings", "auto_confirm_services")
