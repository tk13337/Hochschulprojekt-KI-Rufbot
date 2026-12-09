"""Verlauf „wer hat was wann“ für Terminanfragen und Rückrufwünsche

Revision ID: e5f9a3c2d8b1
Revises: d4e8f2a1b6c7
Create Date: 2026-12-09
"""

import sqlalchemy as sa
from alembic import op

revision = "e5f9a3c2d8b1"
down_revision = "d4e8f2a1b6c7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "activity_log",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("entity_type", sa.String(length=20), nullable=False),
        sa.Column("entity_id", sa.Integer(), nullable=False),
        sa.Column("message", sa.String(length=500), nullable=False),
        sa.Column("actor", sa.String(length=120), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_activity_log_entity_type", "activity_log", ["entity_type"])
    op.create_index("ix_activity_log_entity_id", "activity_log", ["entity_id"])


def downgrade() -> None:
    op.drop_index("ix_activity_log_entity_id", table_name="activity_log")
    op.drop_index("ix_activity_log_entity_type", table_name="activity_log")
    op.drop_table("activity_log")
