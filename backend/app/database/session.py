"""Engine- und Session-Verwaltung.

Für SQLite werden Fremdschlüssel explizit aktiviert. Ein Wechsel auf PostgreSQL
erfolgt ausschließlich über ``DATABASE_URL`` (z. B. ``postgresql+psycopg://...``).
"""

from collections.abc import Iterator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import get_settings


def make_engine(url: str, serverless: bool = False, **kwargs) -> Engine:
    """Erstellt eine Engine.

    * SQLite: Fremdschlüsselprüfung aktivieren.
    * PostgreSQL: tote Verbindungen vor Nutzung erkennen (``pool_pre_ping``; Neon pausiert
      inaktive Datenbanken). Serverless (Vercel): kein eigener Pool (``NullPool``) – das
      Pooling übernimmt der Neon-Pooler (Verbindungsstring mit ``-pooler``).
    """
    if url.startswith("sqlite"):
        kwargs.setdefault("connect_args", {"check_same_thread": False})
    else:
        kwargs.setdefault("pool_pre_ping", True)
        if serverless:
            kwargs.setdefault("poolclass", NullPool)
    engine = create_engine(url, **kwargs)
    if url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _enable_foreign_keys(dbapi_conn, _record):  # pragma: no cover - trivial
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


engine = make_engine(get_settings().database_url, serverless=get_settings().is_serverless)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """FastAPI-Dependency: eine Session pro Request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
