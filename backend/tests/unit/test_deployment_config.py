"""UT-DEPLOY: Konfiguration für den Online-Betrieb (Vercel + Neon PostgreSQL)."""

import pytest
from pydantic import ValidationError
from sqlalchemy.pool import NullPool
from starlette.requests import Request

from app.api.routes.voice import client_ip
from app.core.config import Settings
from app.database.session import make_engine


@pytest.mark.parametrize(
    ("given", "expected"),
    [
        (  # UT-DEPLOY-01: Neon-Verbindungsstring wird auf den psycopg-Treiber umgestellt
            "postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/db?sslmode=require",
            "postgresql+psycopg://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/db?sslmode=require",
        ),
        ("postgres://u:p@host/db", "postgresql+psycopg://u:p@host/db"),  # UT-DEPLOY-02: Kurzform
        ("postgresql+psycopg://u:p@host/db", "postgresql+psycopg://u:p@host/db"),  # UT-DEPLOY-03: unverändert
        ("sqlite:///./x.db", "sqlite:///./x.db"),  # UT-DEPLOY-04: SQLite unverändert
    ],
)
def test_database_url_uses_psycopg(given: str, expected: str) -> None:
    assert Settings(database_url=given).database_url == expected


def test_sqlite_is_refused_on_vercel(monkeypatch) -> None:
    """UT-DEPLOY-05: Auf Vercel (VERCEL=1) darf keine SQLite-Datei genutzt werden (nicht dauerhaft)."""
    monkeypatch.setenv("VERCEL", "1")
    with pytest.raises(ValidationError, match="PostgreSQL"):
        Settings(database_url="sqlite:///./x.db")
    assert Settings(database_url="postgresql://u:p@host/db").is_serverless


def test_serverless_postgres_engine_uses_nullpool() -> None:
    """UT-DEPLOY-06: Serverless -> kein eigener Pool (Neon-Pooler übernimmt), Verbindung wird nicht aufgebaut."""
    engine = make_engine("postgresql+psycopg://u:p@localhost/db", serverless=True)
    assert isinstance(engine.pool, NullPool)
    assert engine.pool._pre_ping is True


def _request(headers: dict[str, str], host: str = "10.0.0.1") -> Request:
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    return Request({"type": "http", "headers": raw, "client": (host, 1234)})


def test_client_ip_behind_proxy() -> None:
    """UT-DEPLOY-07: Hinter Vercel gilt die erste IP aus X-Forwarded-For (sonst teilen sich alle ein Limit)."""
    assert client_ip(_request({"X-Forwarded-For": "203.0.113.7, 10.0.0.1"})) == "203.0.113.7"
    assert client_ip(_request({})) == "10.0.0.1"
