"""Protokoll der Werkzeug-Aufrufe der KI je Gespräch (Qualitätsprüfung)

Revision ID: b8d2f4a6c1e9
Revises: a3c7e1f9b2d4
Create Date: 2026-12-10
"""

import sqlalchemy as sa
from alembic import op

revision = "b8d2f4a6c1e9"
down_revision = "a3c7e1f9b2d4"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "conversation_tool_calls",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "conversation_id",
            sa.Integer(),
            sa.ForeignKey("conversations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("tool", sa.String(length=60), nullable=False),
        sa.Column("ok", sa.Boolean(), nullable=False),
        sa.Column("detail", sa.String(length=300), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_conversation_tool_calls_conversation_id", "conversation_tool_calls", ["conversation_id"])


def downgrade() -> None:
    op.drop_index("ix_conversation_tool_calls_conversation_id", table_name="conversation_tool_calls")
    op.drop_table("conversation_tool_calls")
