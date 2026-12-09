from fastapi import APIRouter, HTTPException, Request, status

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.core.config import get_settings
from app.core.rate_limit import RateLimiter, client_ip
from app.core.security import ACCESS_SCOPE, create_token
from app.schemas.auth import LoginRequest, TokenResponse, UserCreate, UserRead, UserUpdate
from app.services import user_service

router = APIRouter(tags=["Anmeldung & Benutzer"])

# Schutz gegen Durchprobieren von Passwörtern: höchstens 10 Anmeldeversuche je IP in 10 Minuten
login_limiter = RateLimiter(max_calls=10, window_seconds=600)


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
    return user


@router.get("/users", response_model=list[UserRead])
def list_users(db: DbSession, _: AdminUser):
    return user_service.list_users(db)


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(data: UserCreate, db: DbSession, _: AdminUser):
    return user_service.create_user(db, data)


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, data: UserUpdate, db: DbSession, _: AdminUser):
    return user_service.update_user(db, user_id, data)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, db: DbSession, admin: AdminUser) -> None:
    user_service.delete_user(db, user_id, acting_user_id=admin.id)
