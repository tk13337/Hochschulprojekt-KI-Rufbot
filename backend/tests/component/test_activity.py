"""Verlauf „wer hat was wann“ (ACT-01..05), Wiederöffnen und Admin-Übersicht „Aktivitäten“ (ACT-06..08, US-41)."""

from datetime import timedelta

import pytest
from sqlalchemy import select

from app.api.routes import public as public_routes
from app.core.time import now_local
from app.models import ActivityLog
from app.services.retention_service import purge_expired
from tests.conftest import future_slot

NEW = {"customer_name": "Verlauf Test", "customer_phone": "0461 223344", "service_type": "Inspektion"}


@pytest.fixture(autouse=True)
def _reset_status_limiter():
    public_routes.status_limiter.reset()


def _history(client, headers, kind: str, entity_id: int) -> list[dict]:
    res = client.get(f"/api/activity/{kind}/{entity_id}", headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_act_01_staff_actions_with_name(client, staff_headers, staff_user) -> None:
    a = client.post("/api/appointments", json=NEW, headers=staff_headers).json()
    slot = future_slot()
    client.post(
        f"/api/appointments/{a['id']}/propose",
        json={"start": slot.isoformat(), "end": (slot + timedelta(hours=1)).isoformat()},
        headers=staff_headers,
    )
    client.post(
        f"/api/appointments/{a['id']}/status",
        json={"status": "bestaetigt", "staff_note": "Ersatzwagen"},
        headers=staff_headers,
    )
    client.patch(f"/api/appointments/{a['id']}", json={"service_type": "Inspektion + Ölwechsel"}, headers=staff_headers)

    entries = _history(client, staff_headers, "appointment", a["id"])
    assert [e["actor"] for e in entries] == [staff_user.full_name] * 4
    messages = [e["message"] for e in entries]
    assert messages[0] == "Terminanfrage im Dashboard angelegt"
    assert messages[1].startswith(f"Zeitfenster vorgeschlagen: {slot:%d.%m.%Y, %H:%M}")
    assert messages[2] == "Status geändert: Bestätigt – Notiz: Ersatzwagen"
    assert messages[3] == "Angaben bearbeitet: Leistung"


def test_act_02_callback_status_and_bot(client, staff_headers, voice_session) -> None:
    _, h = voice_session
    res = client.post(
        "/api/voice/tools/create_callback_request",
        json={"name": "Bot Kunde", "phone": "0461 777888", "reason": "Rückfrage Rechnung"},
        headers=h,
    ).json()
    cb_id = res["callback_id"]
    client.patch(f"/api/callbacks/{cb_id}", json={"status": "in_bearbeitung"}, headers=staff_headers)
    entries = _history(client, staff_headers, "callback", cb_id)
    assert entries[0]["actor"] == "KI-Assistent" and "Gespräch aufgenommen" in entries[0]["message"]
    assert entries[1]["message"] == "Status geändert: In Bearbeitung"


def test_act_03_customer_cancel_is_logged(client, staff_headers) -> None:
    a = client.post(
        "/api/appointments", json={**NEW, "requested_start": future_slot().isoformat()}, headers=staff_headers
    ).json()
    client.post(
        "/api/public/appointment-cancel",
        json={"reference_code": a["reference_code"], "phone": NEW["customer_phone"], "reason": "krank"},
    )
    last = _history(client, staff_headers, "appointment", a["id"])[-1]
    assert last["actor"] == "Kunde" and "abgesagt" in last["message"] and "krank" in last["message"]


def test_act_04_deleted_and_expired_entries_disappear(db, client, staff_headers) -> None:
    a = client.post("/api/appointments", json=NEW, headers=staff_headers).json()
    assert client.delete(f"/api/appointments/{a['id']}", headers=staff_headers).status_code == 204
    assert db.scalars(select(ActivityLog).where(ActivityLog.entity_id == a["id"])).all() == []

    db.add(
        ActivityLog(
            entity_type="callback",
            entity_id=999,
            message="alt",
            actor="System",
            created_at=now_local() - timedelta(days=400),
        )
    )
    db.commit()
    purge_expired(db)
    assert db.scalars(select(ActivityLog).where(ActivityLog.message == "alt")).all() == []


def test_act_05_requires_login_and_valid_type(client, staff_headers) -> None:
    assert client.get("/api/activity/appointment/1").status_code == 401
    assert client.get("/api/activity/benutzer/1", headers=staff_headers).status_code == 422


CB = {"name": "Rita Rückruf", "phone": "0461 556677", "reason": "Frage zur Rechnung"}


def test_act_06_only_admin_reopens_finished_callback(client, staff_headers, admin_headers, admin_user) -> None:
    """ACT-06: „erledigt“ nur durch Admin zurücknehmbar (sonst 403, Status bleibt); mit Verlaufseintrag."""
    cb = client.post("/api/callbacks", json=CB, headers=staff_headers).json()
    assert client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers).is_success

    for target in ("offen", "in_bearbeitung"):
        res = client.patch(f"/api/callbacks/{cb['id']}", json={"status": target}, headers=staff_headers)
        assert res.status_code == 403
        assert res.json()["detail"] == "Einen erledigten Rückrufwunsch kann nur ein Administrator wieder öffnen."
    assert client.get(f"/api/callbacks/{cb['id']}", headers=staff_headers).json()["status"] == "erledigt"

    # Notiz und Markierung bleiben für alle änderbar; „erledigt“ erneut setzen ist kein Wiederöffnen
    note = {"status": "erledigt", "staff_note": "Kunde zufrieden", "marker": "dringend"}
    assert client.patch(f"/api/callbacks/{cb['id']}", json=note, headers=staff_headers).is_success

    res = client.patch(f"/api/callbacks/{cb['id']}", json={"status": "offen"}, headers=admin_headers)
    assert res.status_code == 200 and res.json()["status"] == "offen"
    last = _history(client, staff_headers, "callback", cb["id"])[-1]
    assert (last["message"], last["actor"]) == ("Wieder geöffnet: Offen", admin_user.full_name)


def test_act_07_overview_lists_who_did_what(client, staff_headers, admin_headers, staff_user, admin_user) -> None:
    """ACT-07: Admin-Übersicht: neueste zuerst, mit Vorgang; Filter nach Person und Art; Namen für den Filter."""
    cb = client.post("/api/callbacks", json=CB, headers=staff_headers).json()
    client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers)
    appt = client.post("/api/appointments", json=NEW, headers=admin_headers).json()

    data = client.get("/api/activity", headers=admin_headers).json()
    assert data["truncated"] is False
    assert data["actors"] == sorted([staff_user.full_name, admin_user.full_name])
    first = data["items"][0]
    assert first["entity_type"] == "appointment" and first["entity_id"] == appt["id"]
    assert first["entity_label"] == "Verlauf Test – Inspektion"
    assert first["actor"] == admin_user.full_name

    by_staff = client.get("/api/activity", params={"actor": staff_user.full_name}, headers=admin_headers).json()
    assert [i["message"] for i in by_staff["items"]] == [
        "Status geändert: Erledigt",
        "Rückrufwunsch im Dashboard erfasst",
    ]
    assert all(i["entity_label"] == "Rita Rückruf – Frage zur Rechnung" for i in by_staff["items"])

    only_appts = client.get("/api/activity", params={"entity_type": "appointment"}, headers=admin_headers).json()
    assert {i["entity_type"] for i in only_appts["items"]} == {"appointment"}


def test_act_08_overview_only_for_admins(client, staff_headers, admin_headers) -> None:
    """ACT-08: Mitarbeitende und Unangemeldete sehen die Übersicht nicht; ungültige Filter werden abgelehnt."""
    assert client.get("/api/activity").status_code == 401
    assert client.get("/api/activity", headers=staff_headers).status_code == 403
    assert client.get("/api/activity", params={"days": 0}, headers=admin_headers).status_code == 422
    assert client.get("/api/activity", params={"entity_type": "user"}, headers=admin_headers).status_code == 422
