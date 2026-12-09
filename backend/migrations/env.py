"""Alembic-Umgebung: nutzt dieselbe DATABASE_URL und dieselben Modelle wie die Anwendung."""

from logging.config import fileConfig

from alembic import context

import app.models  # noqa: F401  (registriert alle Tabellen)
from app.core.config import get_settings
from app.database.base import Base
from app.database.session import make_engine

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata
DATABASE_URL = get_settings().database_url


def run_migrations_offline() -> None:
    """Erzeugt die Migrationen als SQL-Skript, ohne Datenbankverbindung (``alembic upgrade --sql``)."""
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        render_as_batch=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Führt die Migrationen direkt auf der Datenbank aus ``DATABASE_URL`` aus."""
    engine = make_engine(DATABASE_URL)
    with engine.connect() as connection:
        # render_as_batch: nötig, damit ALTER TABLE auch unter SQLite funktioniert
        context.configure(connection=connection, target_metadata=target_metadata, render_as_batch=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
