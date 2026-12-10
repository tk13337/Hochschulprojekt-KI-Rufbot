"""Zentrale Konfiguration.

Alle Werte kommen aus Umgebungsvariablen bzw. einer ``.env``-Datei.
API-Schlüssel werden ausschließlich hier (serverseitig) gelesen und nie an das
Frontend ausgeliefert.
"""

import os
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent

_INSECURE_DEFAULT_SECRET = "dev-only-insecure-secret-change-me"
_DEFAULT_ADMIN_EMAIL = "admin@nordwerk-demo.test"


class Settings(BaseSettings):
    """Laufzeit-Konfiguration der Anwendung."""

    model_config = SettingsConfigDict(
        env_file=(REPO_ROOT / ".env", BACKEND_DIR / ".env"),
        extra="ignore",
    )

    app_name: str = "KI-Rufbot"
    environment: str = "development"  # development | test | production

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'rufbot.db').as_posix()}"

    jwt_secret: str = _INSECURE_DEFAULT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 480
    voice_token_minutes: int = 30

    cors_origins: str = "http://localhost:3000"
    # Adresse der Firmen-Webseite für Links in E-Mails (leer = erste CORS-Origin)
    public_site_url: str = ""
    timezone: str = "Europe/Berlin"
    # Datenschutz: Löschfrist für abgeschlossene Vorgänge und Gespräche (Tage);
    # muss zu RETENTION_DAYS im Frontend (lib/privacy.ts) passen
    retention_days: int = 90
    # Anmeldeversuche je IP in 10 Minuten (Schutz gegen Passwort-Raten)
    login_rate_limit: int = 10
    # Geheimnis für geplante Aufgaben (Vercel Cron sendet "Authorization: Bearer <CRON_SECRET>"); leer = deaktiviert
    cron_secret: str = ""

    # Erst-Administrator (wird nur beim Seeding verwendet)
    admin_email: str = _DEFAULT_ADMIN_EMAIL
    admin_password: str = ""

    # Sprach-KI
    voice_provider: str = "elevenlabs"  # elevenlabs | openai (vorbereitet) | demo
    openai_api_key: str = ""
    openai_realtime_model: str = "gpt-realtime"
    openai_realtime_voice: str = "marin"
    openai_summary_model: str = "gpt-4.1-mini"
    elevenlabs_api_key: str = ""
    elevenlabs_agent_id: str = ""

    # Kalender
    calendar_provider: str = "local"  # local | google

    # Kundenbenachrichtigungen (E-Mail über Brevo; ohne Key: Demo-Modus = nur simulieren + protokollieren)
    brevo_api_key: str = ""
    notify_sender_email: str = ""
    notify_sender_name: str = "NordWerk Kfz-Service (Demo)"

    @property
    def cors_origin_list(self) -> list[str]:
        """Erlaubte Frontend-Adressen für CORS, aus der kommagetrennten Einstellung ``CORS_ORIGINS``."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def site_url(self) -> str:
        """Basis-URL der Firmen-Webseite ohne abschließenden Schrägstrich ("" wenn unbekannt)."""
        url = self.public_site_url or (self.cors_origin_list[0] if self.cors_origin_list else "")
        return url.rstrip("/")

    @property
    def is_serverless(self) -> bool:
        """Läuft die Anwendung als Vercel Function? (Vercel setzt VERCEL=1)"""
        return bool(os.environ.get("VERCEL"))

    @field_validator("admin_email")
    @classmethod
    def _default_admin_email(cls, value: str) -> str:
        """Eine leere ADMIN_EMAIL in der .env darf nie zu einem Konto ohne E-Mail führen (DEF-014)."""
        return value.strip() or _DEFAULT_ADMIN_EMAIL

    @field_validator("database_url")
    @classmethod
    def _use_psycopg_driver(cls, url: str) -> str:
        """Neon/Supabase liefern ``postgresql://…`` – SQLAlchemy soll den Treiber psycopg (v3) nutzen."""
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix) :]
        return url

    @model_validator(mode="after")
    def _refuse_insecure_production(self) -> "Settings":
        if self.environment == "production" and self.jwt_secret == _INSECURE_DEFAULT_SECRET:
            raise ValueError("JWT_SECRET muss in Produktion gesetzt werden.")
        if self.is_serverless and self.database_url.startswith("sqlite"):
            raise ValueError(
                "Auf Vercel ist das Dateisystem nicht dauerhaft: DATABASE_URL muss auf eine "
                "PostgreSQL-Datenbank (z. B. Neon) zeigen."
            )
        return self


@lru_cache
def get_settings() -> Settings:
    """Gibt die (gecachte) Konfiguration zurück."""
    return Settings()
