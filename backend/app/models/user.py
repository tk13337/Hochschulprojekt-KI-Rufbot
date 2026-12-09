"""Datenbankmodell für Benutzerkonten."""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, enum_type
from app.models.enums import UserRole


class User(TimestampMixin, Base):
    """Mitarbeiter mit Zugang zum Dashboard."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(enum_type(UserRole), default=UserRole.STAFF)
    is_active: Mapped[bool] = mapped_column(default=True)
