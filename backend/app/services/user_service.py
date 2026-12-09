"""Benutzerverwaltung und Anmeldung."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, DomainError, NotFoundError
from app.core.security import hash_password, verify_password
from app.models import User
from app.models.enums import UserRole
from app.schemas.auth import UserCreate, UserUpdate


def authenticate(db: Session, email: str, password: str) -> User | None:
    """Gibt den Benutzer zurück, wenn E-Mail und Passwort stimmen und das Konto aktiv ist."""
    user = db.scalars(select(User).where(User.email == email.strip().lower())).first()
    if user is None or not user.is_active or not verify_password(password, user.hashed_password):
        return None
    return user


def list_users(db: Session) -> list[User]:
    """Alle Benutzerkonten, nach Namen sortiert."""
    return list(db.scalars(select(User).order_by(User.full_name)))


def create_user(db: Session, data: UserCreate) -> User:
    """Legt ein Konto an (E-Mail klein geschrieben, Passwort gehasht). ``ConflictError``, wenn vergeben."""
    email = data.email.lower()
    if db.scalars(select(User).where(User.email == email)).first():
        raise ConflictError("Diese E-Mail-Adresse ist bereits registriert.")
    user = User(email=email, full_name=data.full_name, role=data.role, hashed_password=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _other_active_admins(db: Session, user_id: int) -> int:
    return len(
        db.scalars(
            select(User.id).where(User.role == UserRole.ADMIN, User.is_active.is_(True), User.id != user_id)
        ).all()
    )


def update_user(db: Session, user_id: int, data: UserUpdate, acting_user_id: int | None = None) -> User:
    """Ändert einen Benutzer. Schutzregeln: Niemand sperrt sich selbst aus, und es bleibt
    immer mindestens ein aktiver Administrator übrig."""
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("Benutzer nicht gefunden.")
    values = data.model_dump(exclude_unset=True)
    loses_admin = (
        user.role == UserRole.ADMIN
        and user.is_active
        and (values.get("role", UserRole.ADMIN) != UserRole.ADMIN or values.get("is_active", True) is False)
    )
    if loses_admin and user_id == acting_user_id:
        raise DomainError("Sie können Ihre eigene Administratorrolle nicht entziehen oder sich selbst deaktivieren.")
    if loses_admin and _other_active_admins(db, user_id) == 0:
        raise DomainError("Es muss mindestens ein aktiver Administrator bestehen bleiben.")
    if "password" in values:
        user.hashed_password = hash_password(values.pop("password"))
    for field, value in values.items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user_id: int, acting_user_id: int) -> None:
    """Löscht ein Konto; das eigene Konto und der letzte aktive Admin sind geschützt."""
    if user_id == acting_user_id:
        raise DomainError("Sie können Ihr eigenes Konto nicht löschen.")
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("Benutzer nicht gefunden.")
    if user.role == UserRole.ADMIN and user.is_active and _other_active_admins(db, user_id) == 0:
        raise DomainError("Es muss mindestens ein aktiver Administrator bestehen bleiben.")
    db.delete(user)
    db.commit()


def change_own_password(db: Session, user: User, current_password: str, new_password: str) -> None:
    """Setzt ein neues Passwort, wenn das aktuelle stimmt und sich das neue davon unterscheidet."""
    if not verify_password(current_password, user.hashed_password):
        raise DomainError("Das aktuelle Passwort ist falsch.")
    if new_password == current_password:
        raise DomainError("Das neue Passwort muss sich vom aktuellen unterscheiden.")
    user.hashed_password = hash_password(new_password)
    db.commit()
