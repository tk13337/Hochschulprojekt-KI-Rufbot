"""Gemeinsame Test-Fixtures.

Jeder Test erhält eine frische In-Memory-SQLite-Datenbank mit dem
Testunternehmen und der Wissensbasis – Tests sind dadurch unabhängig und
beliebig oft wiederholbar.
"""

import os
from collections.abc import Iterator
from datetime import date, datetime, time, timedelta

os.environ.setdefault("ENVIRONMENT", "test")
os.environ["DATABASE_URL"] = "sqlite://"
# Tests dürfen NIE echte externe Dienste nutzen (keine Kosten, keine echten E-Mails – siehe DEF-015).
# Umgebungsvariablen haben Vorrang vor der .env, daher werden alle Zugangsdaten hier geleert.
for _secret in (
    "OPENAI_API_KEY",
    "ELEVENLABS_API_KEY",
    "ELEVENLABS_AGENT_ID",
    "BREVO_API_KEY",
    "NOTIFY_SENDER_EMAIL",
    "REMOTE_DATABASE_URL",
):
    os.environ[_secret] = ""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import ACCESS_SCOPE, VOICE_SCOPE, create_token, hash_password
from app.core.time import now_local
from app.database.base import Base
from app.database.session import get_db, make_engine
from app.main import app
from app.models import User
from app.models.enums import ConversationChannel, UserRole
from app.seed import seed_company, seed_knowledge
from app.services import conversation_service

STAFF_PASSWORD = "Test-Passwort-123"


@pytest.fixture(autouse=True)
def _reset_login_limiter() -> Iterator[None]:
    from app.api.routes.auth import login_limiter

    login_limiter.reset()
    yield
    login_limiter.reset()


@pytest.fixture
def db() -> Iterator[Session]:
    engine = make_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    seed_company(session)
    seed_knowledge(session)
    session.commit()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def staff_user(db: Session) -> User:
    user = User(
        email="mitarbeiter@nordwerk-demo.test",
        full_name="Test Mitarbeiter",
        role=UserRole.STAFF,
        hashed_password=hash_password(STAFF_PASSWORD),
    )
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def admin_user(db: Session) -> User:
    user = User(
        email="admin@nordwerk-demo.test",
        full_name="Test Admin",
        role=UserRole.ADMIN,
        hashed_password=hash_password(STAFF_PASSWORD),
    )
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def client(db: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def auth_header(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_token(str(user.id), ACCESS_SCOPE, 30)}"}


@pytest.fixture
def staff_headers(staff_user: User) -> dict[str, str]:
    return auth_header(staff_user)


@pytest.fixture
def admin_headers(admin_user: User) -> dict[str, str]:
    return auth_header(admin_user)


@pytest.fixture
def voice_session(db: Session) -> tuple[int, dict[str, str]]:
    """Ein laufendes Web-Sprachgespräch und das zugehörige Gesprächs-Token."""
    conv = conversation_service.start_conversation(db, ConversationChannel.WEB)
    token = create_token(str(conv.id), VOICE_SCOPE, 30)
    return conv.id, {"Authorization": f"Bearer {token}"}


def next_weekday(min_days_ahead: int = 2, weekday: int | None = None) -> date:
    """Nächster Werktag (Mo–Fr) mindestens ``min_days_ahead`` Tage in der Zukunft."""
    day = now_local().date() + timedelta(days=min_days_ahead)  # Firmenzeit, nicht Rechnerzeit (CI läuft in UTC)
    while day.weekday() >= 5 or (weekday is not None and day.weekday() != weekday):
        day += timedelta(days=1)
    return day


def future_slot(hour: int = 10, minute: int = 30, min_days_ahead: int = 2) -> datetime:
    """Ein Zeitpunkt innerhalb der Öffnungszeiten (Mo–Fr 7:30–17:30) in der Zukunft."""
    return datetime.combine(next_weekday(min_days_ahead), time(hour, minute))
