"""Benutzerverwaltung und Anmeldung."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, DomainError, NotFoundError
from app.core.security import hash_password, verify_password
from app.models import User
from app.schemas.auth import UserCreate, UserUpdate


def authenticate(db: Session, email: str, password: str) -> User | None:
    """Gibt den Benutzer zurück, wenn E-Mail und Passwort stimmen und das Konto aktiv ist."""
    user = db.scalars(select(User).where(User.email == email.strip().lower())).first()
    if user is None or not user.is_active or not verify_password(password, user.hashed_password):
        return None
    return user


def list_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.full_name)))


def create_user(db: Session, data: UserCreate) -> User:
    email = data.email.lower()
    if db.scalars(select(User).where(User.email == email)).first():
        raise ConflictError("Diese E-Mail-Adresse ist bereits registriert.")
    user = User(email=email, full_name=data.full_name, role=data.role, hashed_password=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_user(db: Session, user_id: int, data: UserUpdate) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("Benutzer nicht gefunden.")
    values = data.model_dump(exclude_unset=True)
    if "password" in values:
        user.hashed_password = hash_password(values.pop("password"))
    for field, value in values.items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user_id: int, acting_user_id: int) -> None:
    if user_id == acting_user_id:
        raise DomainError("Sie können Ihr eigenes Konto nicht löschen.")
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("Benutzer nicht gefunden.")
    db.delete(user)
    db.commit()
