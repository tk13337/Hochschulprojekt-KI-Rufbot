"""Anmeldung, eigenes Konto und Benutzerverwaltung (Anlegen, Ändern, Löschen nur für Admins)."""

from fastapi import APIRouter, HTTPException, Request, status

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.core.config import get_settings
from app.core.rate_limit import RateLimiter, client_ip
from app.core.security import ACCESS_SCOPE, create_token
from app.schemas.auth import LoginRequest, PasswordChange, TokenResponse, UserCreate, UserRead, UserUpdate
from app.services import user_service

router = APIRouter(tags=["Anmeldung & Benutzer"])

# Schutz gegen Durchprobieren von Passwörtern: höchstens 10 Anmeldeversuche je IP in 10 Minuten
login_limiter = RateLimiter(max_calls=get_settings().login_rate_limit, window_seconds=600)


@router.post("/auth/login", response_model=TokenResponse)
def login(data: LoginRequest, request: Request, db: DbSession) -> TokenResponse:
    """Meldet einen Mitarbeiter an und liefert ein Zugriffstoken."""
    if not login_limiter.allow(client_ip(request)):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Zu viele Anmeldeversuche. Bitte in einigen Minuten erneut versuchen.",
        )
    user = user_service.authenticate(db, data.email, data.password)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="E-Mail oder Passwort ist falsch.")
    token = create_token(str(user.id), ACCESS_SCOPE, get_settings().access_token_minutes)
    return TokenResponse(access_token=token, user=UserRead.model_validate(user))


@router.get("/auth/me", response_model=UserRead)
def me(user: CurrentUser):
    """Das Konto der angemeldeten Person."""
    return user


@router.post("/auth/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(data: PasswordChange, db: DbSession, user: CurrentUser) -> None:
    """Angemeldete Person ändert ihr eigenes Passwort (aktuelles Passwort zur Bestätigung)."""
    # Gleiche Bremse wie beim Login, damit ein offener Browser nicht zum Raten des Passworts dient
    if not login_limiter.allow(f"password:{user.id}"):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Zu viele Versuche. Bitte in einigen Minuten erneut versuchen.",
        )
    user_service.change_own_password(db, user, data.current_password, data.new_password)


@router.get("/users", response_model=list[UserRead])
def list_users(db: DbSession, _: AdminUser):
    """Alle Benutzerkonten (nur Admin)."""
    return user_service.list_users(db)


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(data: UserCreate, db: DbSession, _: AdminUser):
    """Legt ein Konto für Mitarbeitende oder Admins an (nur Admin). 409, wenn die E-Mail vergeben ist."""
    return user_service.create_user(db, data)


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, data: UserUpdate, db: DbSession, admin: AdminUser):
    """Ändert Name, Rolle, Passwort oder Aktiv-Status (nur Admin). Der letzte aktive Admin bleibt geschützt."""
    return user_service.update_user(db, user_id, data, acting_user_id=admin.id)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, db: DbSession, admin: AdminUser) -> None:
    """Löscht ein Konto (nur Admin). Das eigene Konto und der letzte Admin können nicht gelöscht werden."""
    user_service.delete_user(db, user_id, acting_user_id=admin.id)
