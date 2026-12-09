"""Gemeinsame FastAPI-Dependencies: Datenbank, Authentifizierung, Rollen."""

from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import ACCESS_SCOPE, VOICE_SCOPE, decode_token
from app.database.session import get_db
from app.models import User
from app.models.enums import UserRole

_bearer = HTTPBearer(auto_error=False)

DbSession = Annotated[Session, Depends(get_db)]
Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]


def _unauthorized(message: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail=message, headers={"WWW-Authenticate": "Bearer"})


def get_current_user(credentials: Credentials, db: DbSession) -> User:
    """Liefert den angemeldeten, aktiven Mitarbeiter oder 401."""
    if credentials is None:
        raise _unauthorized("Nicht angemeldet.")
    try:
        payload = decode_token(credentials.credentials, ACCESS_SCOPE)
    except jwt.PyJWTError:
        raise _unauthorized("Sitzung ungültig oder abgelaufen.") from None
    user = db.get(User, int(payload["sub"]))
    if user is None or not user.is_active:
        raise _unauthorized("Benutzerkonto nicht verfügbar.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    """Abhängigkeit für Admin-Endpunkte: lässt nur aktive Administratoren durch, sonst HTTP 403."""
    if user.role != UserRole.ADMIN:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="Nur für Administratoren.")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


def get_voice_conversation_id(credentials: Credentials) -> int:
    """Prüft das Gesprächs-Token des Sprachagenten und gibt die Gesprächs-ID zurück."""
    if credentials is None:
        raise _unauthorized("Gesprächs-Token fehlt.")
    try:
        payload = decode_token(credentials.credentials, VOICE_SCOPE)
    except jwt.PyJWTError:
        raise _unauthorized("Gesprächs-Token ungültig oder abgelaufen.") from None
    return int(payload["sub"])


VoiceConversationId = Annotated[int, Depends(get_voice_conversation_id)]
