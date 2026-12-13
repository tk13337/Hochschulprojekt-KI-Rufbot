"""CT-CSYNC-01 bis -04: Gesprächsstatus wird aus den Anfragen nachgezogen (US-38, ADR-17)."""

from app.models.enums import ConversationStatus


def _conversation(client, headers) -> dict:
    res = client.post("/api/conversations", json={"caller_name": "Sync Test"}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def _callback(client, headers, conv_id: int) -> dict:
    body = {"name": "Sync Test", "phone": "0170 1234567", "reason": "Frage", "conversation_id": conv_id}
    return client.post("/api/callbacks", json=body, headers=headers).json()


def _status(client, headers, conv_id: int) -> str:
    return client.get(f"/api/conversations/{conv_id}", headers=headers).json()["status"]


def test_closing_all_requests_closes_and_reopening_reopens(client, staff_headers, admin_headers) -> None:
    """CT-CSYNC-01: Beide Rückrufe erledigt -> Gespräch erledigt; Admin öffnet einen wieder (US-41) -> offen."""
    conv = _conversation(client, staff_headers)
    first, second = (_callback(client, staff_headers, conv["id"]) for _ in range(2))
    client.patch(f"/api/callbacks/{first['id']}", json={"status": "erledigt"}, headers=staff_headers)
    assert _status(client, staff_headers, conv["id"]) == "offen"  # zweiter Rückruf noch offen
    client.patch(f"/api/callbacks/{second['id']}", json={"status": "erledigt"}, headers=staff_headers)
    assert _status(client, staff_headers, conv["id"]) == "erledigt"
    client.patch(f"/api/callbacks/{second['id']}", json={"status": "in_bearbeitung"}, headers=admin_headers)
    assert _status(client, staff_headers, conv["id"]) == "offen"


def test_notes_and_markers_do_not_change_conversation(client, staff_headers) -> None:
    """CT-CSYNC-02: Ein von Hand erledigtes Gespräch bleibt erledigt, wenn nur Notiz oder Markierung geändert werden."""
    conv = _conversation(client, staff_headers)
    cb = _callback(client, staff_headers, conv["id"])
    client.patch(f"/api/conversations/{conv['id']}", json={"status": "erledigt"}, headers=staff_headers)
    client.patch(
        f"/api/callbacks/{cb['id']}", json={"staff_note": "angerufen", "marker": "dringend"}, headers=staff_headers
    )
    assert _status(client, staff_headers, conv["id"]) == "erledigt"


def test_rejected_appointment_counts_as_closed(client, staff_headers) -> None:
    """CT-CSYNC-03: Abgelehnte Terminanfrage ist abgeschlossen -> Gespräch erledigt."""
    conv = _conversation(client, staff_headers)
    body = {"customer_name": "Sync Test", "customer_phone": "0461 223344", "service_type": "Lackierung"}
    appt = client.post("/api/appointments", json={**body, "conversation_id": conv["id"]}, headers=staff_headers).json()
    assert _status(client, staff_headers, conv["id"]) == "offen"
    client.post(f"/api/appointments/{appt['id']}/status", json={"status": "abgelehnt"}, headers=staff_headers)
    assert _status(client, staff_headers, conv["id"]) == "erledigt"


def test_running_conversation_is_left_alone(db, client, staff_headers, voice_session) -> None:
    """CT-CSYNC-04: Während des Anrufs bleibt das Gespräch „laufend“, auch wenn eine Anfrage erledigt wird."""
    conv_id, _ = voice_session
    cb = _callback(client, staff_headers, conv_id)
    client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers)
    assert _status(client, staff_headers, conv_id) == ConversationStatus.LAUFEND.value
