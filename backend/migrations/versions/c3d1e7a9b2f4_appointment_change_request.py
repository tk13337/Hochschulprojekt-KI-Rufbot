"""Änderungswunsch des Kunden an der Terminanfrage

Revision ID: c3d1e7a9b2f4
Revises: 8a300d6a5d10
Create Date: 2026-12-09
"""

import sqlalchemy as sa
from alembic import op

revision = "c3d1e7a9b2f4"
down_revision = "8a300d6a5d10"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("appointment_requests") as batch:
        batch.add_column(sa.Column("change_request", sa.Text(), nullable=True))
        batch.add_column(sa.Column("change_requested_at", sa.DateTime(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("appointment_requests") as batch:
        batch.drop_column("change_requested_at")
        batch.drop_column("change_request")
