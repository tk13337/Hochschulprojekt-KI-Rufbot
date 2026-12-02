"""CT-CB / CT-KB / CT-CONV / CT-DASH / CT-CAL: Rückrufe, Wissensbasis, Gespräche, Dashboard, Kalender."""

from datetime import timedelta

from tests.conftest import future_slot, next_weekday

# --- Rückrufe ---------------------------------------------------------------


def test_callback_lifecycle(client, staff_headers) -> None:
    """CT-CB-01: anlegen -> in Bearbeitung -> erledigt."""
    res = client.post(
        "/api/callbacks",
        json={"name": "Max Test", "phone": "0170 1234567", "reason": "Frage zur Rechnung"},
        headers=staff_headers,
    )
    assert res.status_code == 201
    cb = res.json()
    assert cb["status"] == "offen" and cb["phone"] == "+491701234567"
    for status in ("in_bearbeitung", "erledigt"):
        res = client.patch(f"/api/callbacks/{cb['id']}", json={"status": status}, headers=staff_headers)
        assert res.json()["status"] == status


def test_callback_requires_reason_and_valid_phone(client, staff_headers) -> None:
    """CT-CB-02"""
    assert (
        client.post(
            "/api/callbacks", json={"name": "Max", "phone": "0170 1234567", "reason": ""}, headers=staff_headers
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/callbacks", json={"name": "Max", "phone": "12", "reason": "x" * 5}, headers=staff_headers
        ).status_code
        == 422
    )


# --- Wissensbasis -------------------------------------------------------------


def test_knowledge_crud(client, staff_headers) -> None:
    """CT-KB-01: anlegen, suchen, ändern, löschen."""
    res = client.post(
        "/api/knowledge",
        json={
            "category": "leistungen",
            "title": "Achsvermessung",
            "content": "Achsvermessung für 89 Euro.",
            "keywords": "spur, lenkung",
        },
        headers=staff_headers,
    )
    assert res.status_code == 201
    entry_id = res.json()["id"]

    hits = client.get("/api/knowledge/search", params={"q": "Spur einstellen"}, headers=staff_headers).json()
    assert hits[0]["entry"]["id"] == entry_id

    res = client.patch(
        f"/api/knowledge/{entry_id}", json={"content": "Achsvermessung für 99 Euro."}, headers=staff_headers
    )
    assert res.json()["content"] == "Achsvermessung für 99 Euro."

    assert client.delete(f"/api/knowledge/{entry_id}", headers=staff_headers).status_code == 204
    assert client.get(f"/api/knowledge/{entry_id}", headers=staff_headers).status_code == 404


def test_knowledge_filter_by_category_and_text(client, staff_headers) -> None:
    """CT-KB-02"""
    prices = client.get("/api/knowledge", params={"category": "preise"}, headers=staff_headers).json()
    assert prices and all(e["category"] == "preise" for e in prices)
    found = client.get("/api/knowledge", params={"q": "Klima"}, headers=staff_headers).json()
    assert {e["title"] for e in found} >= {"Klimaservice", "Preis Klimaservice"}


# --- Gespräche ----------------------------------------------------------------


def test_manual_conversation_create_update_delete(client, staff_headers) -> None:
    """CT-CONV-01"""
    res = client.post(
        "/api/conversations",
        json={
            "category": "allgemeine_frage",
            "caller_name": "Anna",
            "concern": "Frage zu Öffnungszeiten",
            "summary": "Beantwortet.",
        },
        headers=staff_headers,
    )
    assert res.status_code == 201
    conv = res.json()
    assert conv["channel"] == "manuell"
    res = client.patch(f"/api/conversations/{conv['id']}", json={"status": "erledigt"}, headers=staff_headers)
    assert res.json()["status"] == "erledigt"
    assert client.delete(f"/api/conversations/{conv['id']}", headers=staff_headers).status_code == 204


def test_conversation_filters(client, staff_headers) -> None:
    """CT-CONV-02"""
    client.post("/api/conversations", json={"category": "terminwunsch", "caller_name": "Bernd"}, headers=staff_headers)
    client.post(
        "/api/conversations", json={"category": "rueckrufwunsch", "caller_name": "Clara"}, headers=staff_headers
    )
    res = client.get("/api/conversations", params={"category": "terminwunsch"}, headers=staff_headers).json()
    assert [c["caller_name"] for c in res] == ["Bernd"]
    res = client.get("/api/conversations", params={"q": "Clara"}, headers=staff_headers).json()
    assert [c["caller_name"] for c in res] == ["Clara"]


def test_deleting_conversation_keeps_linked_callback(client, staff_headers) -> None:
    """CT-CONV-03: Löschung des Gesprächs entfernt nur den Verweis."""
    conv = client.post("/api/conversations", json={"caller_name": "Dora"}, headers=staff_headers).json()
    cb = client.post(
        "/api/callbacks",
        json={"name": "Dora", "phone": "0461 123456", "reason": "Rückfrage", "conversation_id": conv["id"]},
        headers=staff_headers,
    ).json()
    client.delete(f"/api/conversations/{conv['id']}", headers=staff_headers)
    assert client.get(f"/api/callbacks/{cb['id']}", headers=staff_headers).json()["conversation_id"] is None


# --- Dashboard ----------------------------------------------------------------


def test_dashboard_counts_real_data(client, staff_headers) -> None:
    """CT-DASH-01: Kennzahlen entsprechen exakt den gespeicherten Daten."""
    empty = client.get("/api/dashboard/stats", headers=staff_headers).json()
    assert empty["conversations_total"] == 0 and empty["callbacks_open"] == 0

    client.post("/api/conversations", json={"caller_name": "Eva"}, headers=staff_headers)
    client.post(
        "/api/callbacks", json={"name": "Eva", "phone": "0461 123456", "reason": "Rückfrage"}, headers=staff_headers
    )
    client.post(
        "/api/appointments",
        json={"customer_name": "Eva", "customer_phone": "0461 123456", "service_type": "Ölwechsel"},
        headers=staff_headers,
    )
    stats = client.get("/api/dashboard/stats", headers=staff_headers).json()
    assert stats["conversations_total"] == 1
    assert stats["conversations_today"] == 1
    assert stats["callbacks_open"] == 1
    assert stats["appointments_open"] == 1
    assert stats["resolved_total"] == 0
    assert len(stats["recent_activity"]) == 3


# --- Kalender -----------------------------------------------------------------


def test_availability_and_blocker(client, staff_headers) -> None:
    """CT-CAL-01: Sperrzeit entfernt Fenster aus der Verfügbarkeit."""
    day = next_weekday(3)
    before = client.get(
        "/api/calendar/availability", params={"date_from": day.isoformat(), "days": 1}, headers=staff_headers
    ).json()
    start = future_slot(9, 30, 3).replace(year=day.year, month=day.month, day=day.day)
    res = client.post(
        "/api/calendar/blockers",
        json={
            "title": "Betriebsversammlung",
            "start": start.isoformat(),
            "end": (start + timedelta(hours=2)).isoformat(),
        },
        headers=staff_headers,
    )
    assert res.status_code == 201
    after = client.get(
        "/api/calendar/availability", params={"date_from": day.isoformat(), "days": 1}, headers=staff_headers
    ).json()
    assert len(after) == len(before) - 2
    assert client.delete(f"/api/calendar/blockers/{res.json()['id']}", headers=staff_headers).status_code == 204


def test_appointment_events_cannot_be_deleted_as_blocker(client, staff_headers) -> None:
    """CT-CAL-02"""
    appt = client.post(
        "/api/appointments",
        json={
            "customer_name": "Finn",
            "customer_phone": "0461 123456",
            "service_type": "HU",
            "requested_start": future_slot().isoformat(),
        },
        headers=staff_headers,
    ).json()
    res = client.delete(f"/api/calendar/blockers/{appt['calendar_event']['id']}", headers=staff_headers)
    assert res.status_code == 400
