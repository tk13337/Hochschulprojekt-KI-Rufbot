"""CT-AUTH / CT-SET: Anmeldung, Zugriffsschutz und Einstellungen (Komponenten-Ebene)."""

import pytest

from tests.conftest import STAFF_PASSWORD

PROTECTED = [
    ("GET", "/api/dashboard/stats"),
    ("GET", "/api/conversations"),
    ("GET", "/api/appointments"),
    ("GET", "/api/callbacks"),
    ("GET", "/api/knowledge"),
    ("GET", "/api/settings/company"),
]


@pytest.mark.parametrize(("method", "url"), PROTECTED)
def test_protected_routes_require_login(client, method: str, url: str) -> None:
    """CT-AUTH-01: ohne Token -> 401."""
    assert client.request(method, url).status_code == 401


def test_login_success_returns_token(client, staff_user) -> None:
    """CT-AUTH-02"""
    res = client.post("/api/auth/login", json={"email": staff_user.email, "password": STAFF_PASSWORD})
    assert res.status_code == 200
    token = res.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == staff_user.email


def test_login_wrong_password(client, staff_user) -> None:
    """CT-AUTH-03"""
    res = client.post("/api/auth/login", json={"email": staff_user.email, "password": "falsch"})
    assert res.status_code == 401


def test_password_is_stored_hashed(staff_user) -> None:
    """CT-AUTH-04: Passwort nie im Klartext."""
    assert STAFF_PASSWORD not in staff_user.hashed_password
    assert staff_user.hashed_password.startswith("$2")


def test_invalid_token_rejected(client) -> None:
    """CT-AUTH-05"""
    res = client.get("/api/auth/me", headers={"Authorization": "Bearer abc.def.ghi"})
    assert res.status_code == 401


def test_voice_token_cannot_access_dashboard(client, voice_session) -> None:
    """CT-AUTH-06: Gesprächs-Token ist kein Mitarbeiter-Login."""
    _, headers = voice_session
    assert client.get("/api/dashboard/stats", headers=headers).status_code == 401


def test_staff_cannot_change_company_settings(client, staff_headers) -> None:
    """CT-SET-01: nur Admins ändern Stammdaten."""
    current = client.get("/api/settings/company", headers=staff_headers).json()
    res = client.put("/api/settings/company", json=current, headers=staff_headers)
    assert res.status_code == 403


def test_admin_updates_opening_hours(client, admin_headers) -> None:
    """CT-SET-02"""
    data = client.get("/api/settings/company", headers=admin_headers).json()
    data["opening_hours"]["sat"] = [["09:00", "13:00"]]
    res = client.put("/api/settings/company", json=data, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["opening_hours"]["sat"] == [["09:00", "13:00"]]


def test_invalid_opening_hours_rejected(client, admin_headers) -> None:
    """CT-SET-03"""
    data = client.get("/api/settings/company", headers=admin_headers).json()
    data["opening_hours"]["mon"] = [["18:00", "08:00"]]
    assert client.put("/api/settings/company", json=data, headers=admin_headers).status_code == 422


def test_integration_status_never_exposes_keys(client, staff_headers) -> None:
    """CT-SET-04: API-Schlüssel erscheinen nie in Antworten."""
    body = client.get("/api/settings/integrations", headers=staff_headers).json()
    assert set(body) == {
        "voice_provider",
        "voice_configured",
        "calendar_provider",
        "telephony_configured",
        "email_provider",
        "email_configured",
    }


def test_public_company_info_without_login(client) -> None:
    """CT-SET-05"""
    res = client.get("/api/public/company")
    assert res.status_code == 200
    assert res.json()["is_demo_data"] is False


def test_set_06_direct_booking_services_validated(client, admin_headers) -> None:
    """CT-SET-06: Auswahl der direkt buchbaren Leistungen – Standard, Auswahlliste, Prüfung unbekannter Werte."""
    data = client.get("/api/settings/company", headers=admin_headers).json()
    assert data["auto_confirm_services"] == ["reifenwechsel", "oelwechsel"]
    assert {c["key"] for c in data["routine_service_choices"]} >= {"reifenwechsel", "oelwechsel", "inspektion"}

    data["auto_confirm_services"] = ["oelwechsel", "inspektion", "oelwechsel"]
    res = client.put("/api/settings/company", json=data, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["auto_confirm_services"] == ["oelwechsel", "inspektion"]

    data["auto_confirm_services"] = ["motorinstandsetzung"]
    assert client.put("/api/settings/company", json=data, headers=admin_headers).status_code == 422


def test_set_07_custom_direct_booking_service(client, admin_headers) -> None:
    """CT-SET-07: Eigene Leistung anlegen und anhaken; Doppelte, Problem-Wörter und Fremdschlüssel abgelehnt (US-39)."""
    data = client.get("/api/settings/company", headers=admin_headers).json()
    assert data["custom_routine_services"] == []
    wiper = {
        "key": "eigen_wischer",
        "label": "  Scheibenwischer   wechseln ",
        "keywords": ["Wischblätter", " ", "wischblätter"],
    }
    data["custom_routine_services"] = [wiper]
    data["auto_confirm_services"] = ["eigen_wischer", "reifenwechsel"]
    res = client.put("/api/settings/company", json=data, headers=admin_headers)
    assert res.status_code == 200, res.text
    saved = res.json()
    assert saved["custom_routine_services"] == [
        {"key": "eigen_wischer", "label": "Scheibenwischer wechseln", "keywords": ["Wischblätter"]}
    ]
    assert saved["auto_confirm_services"] == ["reifenwechsel", "eigen_wischer"]

    for bad in (
        {"key": "eigen_x", "label": "Reifenwechsel"},  # gibt es schon
        {"key": "eigen_y", "label": "Bremsen prüfen"},  # Problem-Wort
        {"key": "reifenwechsel", "label": "Wäsche"},  # Schlüssel nicht im eigenen Bereich
    ):
        body = {**saved, "custom_routine_services": [*saved["custom_routine_services"], bad]}
        assert client.put("/api/settings/company", json=body, headers=admin_headers).status_code == 422, bad

    # Eigene Leistung gelöscht, aber noch angehakt -> abgelehnt
    body = {**saved, "custom_routine_services": []}
    assert client.put("/api/settings/company", json=body, headers=admin_headers).status_code == 422
