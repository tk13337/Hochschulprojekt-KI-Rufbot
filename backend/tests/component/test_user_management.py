"""Benutzerverwaltung: Anlegen, Ändern, Schutz vor Aussperren (USR-01 bis USR-06)."""

import pytest

from app.core.errors import DomainError
from app.core.security import hash_password
from app.models import User
from app.models.enums import UserRole
from app.schemas.auth import UserUpdate
from app.services.user_service import delete_user, update_user

PW = "Sicheres-Passwort-1"


def _create(client, headers, email, role="staff"):
    return client.post(
        "/api/users",
        headers=headers,
        json={"email": email, "full_name": "Neu Person", "password": PW, "role": role},
    )


def test_usr_01_admin_creates_staff_and_admin_who_can_log_in(client, admin_headers) -> None:
    for email, role in [("neu.staff@example.test", "staff"), ("Neu.Admin@Example.test", "admin")]:
        res = _create(client, admin_headers, email, role)
        assert res.status_code == 201 and res.json()["role"] == role
        login = client.post("/api/auth/login", json={"email": email, "password": PW})
        assert login.status_code == 200 and login.json()["user"]["role"] == role


def test_usr_02_duplicate_email_and_short_password_are_rejected(client, admin_headers) -> None:
    assert _create(client, admin_headers, "doppelt@example.test").status_code == 201
    assert _create(client, admin_headers, "DOPPELT@example.test").status_code == 409
    res = client.post(
        "/api/users",
        headers=admin_headers,
        json={"email": "x@example.test", "full_name": "X Y", "password": "kurz"},
    )
    assert res.status_code == 422


def test_usr_03_staff_cannot_manage_users(client, staff_headers) -> None:
    assert client.get("/api/users", headers=staff_headers).status_code == 403
    assert _create(client, staff_headers, "x@example.test").status_code == 403


def test_usr_04_admin_cannot_lock_out_himself(client, admin_headers, admin_user) -> None:
    for change in ({"role": "staff"}, {"is_active": False}):
        res = client.patch(f"/api/users/{admin_user.id}", headers=admin_headers, json=change)
        assert res.status_code == 400
    assert client.delete(f"/api/users/{admin_user.id}", headers=admin_headers).status_code == 400


def test_usr_05_role_change_password_reset_and_delete(client, admin_headers) -> None:
    uid = _create(client, admin_headers, "wechsel@example.test").json()["id"]
    assert client.patch(f"/api/users/{uid}", headers=admin_headers, json={"role": "admin"}).json()["role"] == "admin"
    assert (
        client.patch(f"/api/users/{uid}", headers=admin_headers, json={"password": "Ganz-Neues-PW-9"}).status_code
        == 200
    )
    assert (
        client.post(
            "/api/auth/login", json={"email": "wechsel@example.test", "password": "Ganz-Neues-PW-9"}
        ).status_code
        == 200
    )
    assert client.delete(f"/api/users/{uid}", headers=admin_headers).status_code == 204


def test_usr_06_last_active_admin_stays(db, client, admin_headers, admin_user) -> None:
    other = User(
        email="zweit@example.test",
        full_name="Zweit Admin",
        role=UserRole.ADMIN,
        hashed_password=hash_password(PW),
    )
    db.add(other)
    db.commit()
    # zweiten Admin herabstufen geht (der erste bleibt) ...
    assert client.patch(f"/api/users/{other.id}", headers=admin_headers, json={"role": "staff"}).status_code == 200
    # ... aber der letzte aktive Admin kann nicht herabgestuft, deaktiviert oder gelöscht werden
    with pytest.raises(DomainError):
        update_user(db, admin_user.id, UserUpdate(role=UserRole.STAFF), acting_user_id=other.id)
    with pytest.raises(DomainError):
        update_user(db, admin_user.id, UserUpdate(is_active=False), acting_user_id=other.id)
    with pytest.raises(DomainError):
        delete_user(db, admin_user.id, acting_user_id=other.id)


def test_usr_07_user_changes_own_password(client, staff_headers, staff_user) -> None:
    from tests.conftest import STAFF_PASSWORD

    url = "/api/auth/password"
    wrong = client.post(
        url, headers=staff_headers, json={"current_password": "falsch", "new_password": "Mein-Neues-PW-1"}
    )
    assert wrong.status_code == 400 and "aktuelle Passwort" in wrong.json()["detail"]
    same = client.post(
        url, headers=staff_headers, json={"current_password": STAFF_PASSWORD, "new_password": STAFF_PASSWORD}
    )
    assert same.status_code == 400
    short = client.post(url, headers=staff_headers, json={"current_password": STAFF_PASSWORD, "new_password": "kurz"})
    assert short.status_code == 422
    ok = client.post(
        url, headers=staff_headers, json={"current_password": STAFF_PASSWORD, "new_password": "Mein-Neues-PW-1"}
    )
    assert ok.status_code == 204
    login = {"email": staff_user.email}
    assert client.post("/api/auth/login", json={**login, "password": STAFF_PASSWORD}).status_code == 401
    assert client.post("/api/auth/login", json={**login, "password": "Mein-Neues-PW-1"}).status_code == 200
    assert client.post(url, json={"current_password": "x", "new_password": "Mein-Neues-PW-2"}).status_code == 401
