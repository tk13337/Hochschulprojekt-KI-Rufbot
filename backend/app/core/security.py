"""Passwort-Hashing (bcrypt) und signierte Tokens (JWT).

Zwei Token-Arten werden unterschieden (Claim ``scope``):

* ``access`` – Anmeldung eines Mitarbeiters am Dashboard
* ``voice``  – kurzlebiges Token für genau ein Sprachgespräch; berechtigt nur
  zum Aufruf der Agent-Tools für diese Gesprächs-ID
"""

from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
import jwt

from app.core.config import get_settings

ACCESS_SCOPE = "access"
VOICE_SCOPE = "voice"


def hash_password(password: str) -> str:
    """Erzeugt einen bcrypt-Hash (inkl. Salt)."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    """Prüft ein Passwort gegen einen gespeicherten Hash."""
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def create_token(subject: str, scope: str, minutes: int, extra: dict[str, Any] | None = None) -> str:
    """Erstellt ein signiertes JWT mit Ablaufzeit."""
    settings = get_settings()
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": subject,
        "scope": scope,
        "iat": now,
        "exp": now + timedelta(minutes=minutes),
        **(extra or {}),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_token(token: str, expected_scope: str) -> dict[str, Any]:
    """Prüft Signatur, Ablauf und Scope. Wirft ``jwt.PyJWTError`` bei ungültigem Token."""
    settings = get_settings()
    payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    if payload.get("scope") != expected_scope:
        raise jwt.InvalidTokenError("Falscher Token-Typ")
    return payload
