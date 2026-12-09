"""Hinweise „fiktiv/Testnummer“ aus Firmendaten und Wissensbasis entfernen

Die Webseite tritt ohne Demo-Kennzeichnung auf (Hinweis steht nur noch im Impressum).
Reine Datenänderung; nur exakt diese Markierungen werden entfernt, sonst bleibt alles unverändert.

Revision ID: d4e8f2a1b6c7
Revises: c3d1e7a9b2f4
Create Date: 2026-12-09
"""

import sqlalchemy as sa
from alembic import op

revision = "d4e8f2a1b6c7"
down_revision = "c3d1e7a9b2f4"
branch_labels = None
depends_on = None

MARKERS = [" (fiktives Testunternehmen)", " (fiktive Adresse)", " (Testnummer)"]


def _strip(table: str, column: str) -> None:
    expr = column
    for marker in MARKERS:
        expr = f"REPLACE({expr}, '{marker}', '')"
    op.execute(sa.text(f"UPDATE {table} SET {column} = {expr}"))


def upgrade() -> None:
    for column in ("name", "address", "phone", "description"):
        _strip("company_settings", column)
    _strip("knowledge_base_entries", "content")
    op.execute(sa.text("UPDATE company_settings SET is_demo_data = :f").bindparams(f=False))


def downgrade() -> None:
    # Reine Textbereinigung – nicht umkehrbar (Markierungen werden nicht wieder eingefügt)
    pass
