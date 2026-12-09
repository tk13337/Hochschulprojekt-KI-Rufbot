"""Deklarative Basisklasse und gemeinsame Spalten-Helfer für alle ORM-Modelle."""

from datetime import datetime
from enum import Enum

from sqlalchemy import Enum as SAEnum
from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.core.time import now_local

# Einheitliche Namenskonvention -> stabile, migrationsfreundliche Constraint-Namen
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Basisklasse aller Datenbankmodelle; einheitliche Namen für Indizes und Fremdschlüssel."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def enum_type(enum_cls: type[Enum]) -> SAEnum:
    """Speichert Enums als VARCHAR mit ihrem Wert (portabel zwischen SQLite und PostgreSQL)."""
    return SAEnum(
        enum_cls,
        native_enum=False,
        create_constraint=False,
        length=32,
        values_callable=lambda e: [m.value for m in e],
    )


class TimestampMixin:
    """Erstellungs- und Änderungszeitpunkt (lokale Zeit)."""

    created_at: Mapped[datetime] = mapped_column(default=now_local)
    updated_at: Mapped[datetime] = mapped_column(default=now_local, onupdate=now_local)
