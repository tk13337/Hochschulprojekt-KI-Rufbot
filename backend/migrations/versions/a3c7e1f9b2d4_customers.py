"""Kundentabelle mit fester Kundennummer; bestehende Kontakte werden übernommen

Revision ID: a3c7e1f9b2d4
Revises: f7a2b9c4d1e3
Create Date: 2026-12-10
"""

from datetime import datetime

import sqlalchemy as sa
from alembic import op

revision = "a3c7e1f9b2d4"
down_revision = "f7a2b9c4d1e3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    customers = op.create_table(
        "customers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("phone", sa.String(length=40), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sqlite_autoincrement=True,
    )
    op.create_index("ix_customers_phone", "customers", ["phone"], unique=True)

    # Bestehende Kontakte übernehmen: Kundennummern in der Reihenfolge des ersten Kontakts,
    # Name/E-Mail aus dem jüngsten Kontakt, der sie enthält.
    conn = op.get_bind()
    rows = conn.execute(
        sa.text(
            "SELECT customer_phone, customer_name, customer_email, created_at FROM appointment_requests "
            "UNION ALL SELECT phone, name, NULL, created_at FROM callback_requests "
            "UNION ALL SELECT caller_phone, caller_name, NULL, started_at FROM conversations "
            "WHERE caller_phone IS NOT NULL"
        )
    ).all()
    # SQLite liefert Zeitstempel als Text, PostgreSQL als datetime
    rows = [(p, n, e, datetime.fromisoformat(t) if isinstance(t, str) else t) for p, n, e, t in rows]
    by_phone: dict[str, dict] = {}
    for phone, name, email, ts in sorted(rows, key=lambda r: r[3]):
        if not phone:
            continue
        entry = by_phone.setdefault(phone, {"phone": phone, "name": None, "email": None, "created_at": ts})
        entry["name"] = name or entry["name"]
        entry["email"] = email or entry["email"]
        entry["updated_at"] = ts
    if by_phone:
        op.bulk_insert(customers, sorted(by_phone.values(), key=lambda e: e["created_at"]))


def downgrade() -> None:
    op.drop_index("ix_customers_phone", table_name="customers")
    op.drop_table("customers")
