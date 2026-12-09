"""Ein- und Ausgabeformate für Anmeldung und Benutzerverwaltung."""

from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import UserRole
from app.schemas.common import Email, ORMModel


class LoginRequest(BaseModel):
    """Anmeldedaten."""

    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=72)


class UserRead(ORMModel):
    """Benutzerkonto ohne Passwort."""

    id: int
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    """Ergebnis der Anmeldung: Zugriffstoken und Konto."""

    access_token: str
    token_type: str = "bearer"
    user: UserRead


class UserCreate(BaseModel):
    """Neues Konto; Passwort mindestens 10 Zeichen."""

    email: Email
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=10, max_length=72)
    role: UserRole = UserRole.STAFF


class UserUpdate(BaseModel):
    """Änderbare Angaben eines Kontos (nur gesetzte Felder werden übernommen)."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    password: str | None = Field(default=None, min_length=10, max_length=72)
    role: UserRole | None = None
    is_active: bool | None = None


class PasswordChange(BaseModel):
    """Eigenes Passwort ändern: das aktuelle Passwort muss zur Bestätigung angegeben werden."""

    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=10, max_length=72)
