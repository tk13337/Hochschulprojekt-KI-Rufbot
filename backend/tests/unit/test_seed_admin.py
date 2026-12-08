"""UT-SEED: Anlage des Erst-Administrators (Regressionstests für DEF-014)."""

import pytest
from sqlalchemy import select

from app import seed
from app.core.config import Settings
from app.models import User


def test_empty_admin_email_falls_back_to_default() -> None:
    """UT-SEED-01: leere ADMIN_EMAIL in der .env -> Standardadresse statt leerem Konto."""
    assert Settings(admin_email="").admin_email == "admin@nordwerk-demo.test"
    assert Settings(admin_email="   ").admin_email == "admin@nordwerk-demo.test"


def test_existing_admin_is_recognized(db, monkeypatch) -> None:
    """UT-SEED-02: zweiter Seed-Lauf legt kein weiteres Admin-Konto an."""
    monkeypatch.setattr(seed, "get_settings", lambda: Settings(admin_email=""))
    assert seed.seed_admin(db) is not None  # erstes Konto mit Standardadresse
    db.commit()
    assert seed.seed_admin(db) is None
    db.commit()
    emails = db.scalars(select(User.email)).all()
    assert emails == ["admin@nordwerk-demo.test"]


def test_invalid_admin_email_is_refused(db, monkeypatch) -> None:
    """UT-SEED-03: ungültige Adresse -> Abbruch statt Konto ohne gültige E-Mail."""
    monkeypatch.setattr(seed, "get_settings", lambda: Settings(admin_email="kein-at-zeichen"))
    with pytest.raises(ValueError):
        seed.seed_admin(db)
