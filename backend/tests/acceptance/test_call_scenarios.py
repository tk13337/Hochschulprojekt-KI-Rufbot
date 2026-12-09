"""AT: Akzeptanztests der 7 Gesprächsszenarien (NordWerk Kfz-Service).

Wichtig: Diese Tests prüfen die **Tool-Ebene** – also genau die Aufrufe, die der
Sprachagent in einem echten Gespräch ausführt, und das sichtbare Ergebnis im
Dashboard. Das Sprachmodell selbst (Spracherkennung, Formulierung) wird hier
NICHT getestet; dafür gibt es manuelle Gesprächstests (siehe docs/testing).
"""

from datetime import timedelta

from tests.conftest import future_slot


def tool(client, headers, tool_name: str, /, **args) -> dict:
    res = client.post(f"/api/voice/tools/{tool_name}", json=args, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_at01_caller_asks_opening_hours(client, voice_session, staff_headers) -> None:
    """AT-01: Kunde fragt nach Öffnungszeiten -> korrekte Info aus der Wissensbasis, Gespräch dokumentiert."""
    conv_id, h = voice_session
    res = tool(client, h, "search_knowledge", query="Wann habt ihr samstags offen?")
    assert res["found"] is True
    assert "Samstag 8:00 bis 12:00 Uhr" in res["results"][0]["content"]

    tool(
        client,
        h,
        "save_conversation_summary",
        category="allgemeine_frage",
        concern="Öffnungszeiten Samstag",
        summary="Anrufer fragte nach Samstags-Öffnungszeiten; beantwortet.",
        resolved=True,
    )
    conv = client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()
    assert conv["category"] == "allgemeine_frage" and conv["status"] == "erledigt"


def test_at02_caller_asks_about_service(client, voice_session) -> None:
    """AT-02: Kunde fragt nach einer Leistung und deren Preis."""
    _, h = voice_session
    res = tool(client, h, "search_knowledge", query="Was kostet bei euch der Klimaservice?")
    assert res["found"] is True
    assert any("99 Euro" in r["content"] for r in res["results"])


def test_at03_caller_books_workshop_appointment(client, voice_session, staff_headers) -> None:
    """AT-03: Terminwunsch -> freie Zeiten -> Auswahl -> Anfrage 'vorgeschlagen' (nicht bestätigt) im Dashboard."""
    conv_id, h = voice_session
    day = future_slot().date()
    slots = tool(client, h, "check_availability", date_from=day.isoformat(), days=3)["slots"]
    chosen = slots[1]["start"]

    res = tool(
        client,
        h,
        "create_appointment_request",
        customer_name="Erika Muster",
        customer_phone="0461 987654",
        service_type="Inspektion",
        preferred_period="diese Woche vormittags",
        requested_start=chosen,
        notes="VW Golf 2018",
    )
    assert res["success"] is True and res["status"] == "vorgeschlagen"
    assert "NICHT verbindlich" in res["message"]

    # Das gewählte Fenster wird nicht mehr angeboten (keine Doppelbuchung)
    again = tool(client, h, "check_availability", date_from=day.isoformat(), days=3)["slots"]
    assert chosen not in [s["start"] for s in again]

    appts = client.get("/api/appointments", headers=staff_headers).json()
    assert len(appts) == 1
    assert appts[0]["status"] == "vorgeschlagen" and appts[0]["conversation_id"] == conv_id
    conv = client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()
    assert conv["category"] == "terminwunsch" and conv["caller_phone"] == "+49461987654"


def test_at04_caller_requests_callback(client, voice_session, staff_headers) -> None:
    """AT-04: Rückrufwunsch wird vollständig erfasst und erscheint als 'offen'."""
    conv_id, h = voice_session
    res = tool(
        client,
        h,
        "create_callback_request",
        name="Max Muster",
        phone="0170 1234567",
        reason="Möchte mit Meister über Getriebegeräusch sprechen",
        preferred_time="morgen ab 14 Uhr",
    )
    assert res["success"] is True
    cbs = client.get("/api/callbacks", params={"status": "offen"}, headers=staff_headers).json()
    assert len(cbs) == 1
    assert cbs[0]["preferred_time"] == "morgen ab 14 Uhr" and cbs[0]["conversation_id"] == conv_id


def test_at05_incomplete_phone_number_is_detected(client, voice_session, staff_headers) -> None:
    """AT-05: Unvollständige Nummer -> Fehler mit Nachfrage-Hinweis, nichts gespeichert; nach Korrektur gespeichert."""
    _, h = voice_session
    res = tool(client, h, "create_callback_request", name="Max Muster", phone="0170 12", reason="Rückfrage Rechnung")
    assert res["success"] is False and res["error"] == "invalid_phone"
    assert "erneut" in res["message"] or "noch einmal" in res["message"]
    assert client.get("/api/callbacks", headers=staff_headers).json() == []

    res = tool(
        client, h, "create_callback_request", name="Max Muster", phone="0170 1234567", reason="Rückfrage Rechnung"
    )
    assert res["success"] is True


def test_at06_unknown_question_is_not_invented(client, voice_session, staff_headers) -> None:
    """AT-06: Frage ohne Antwort in der Wissensbasis -> found=false + Anweisung, nichts zu erfinden; Rückruf möglich."""
    conv_id, h = voice_session
    res = tool(client, h, "search_knowledge", query="Lackiert ihr auch Wohnmobildächer?")
    assert res["found"] is False and res["results"] == []
    assert "Erfinde keine Antwort" in res["instruction"]

    tool(
        client,
        h,
        "create_callback_request",
        name="Olga Test",
        phone="0461 555666",
        reason="Frage zu Wohnmobil-Lackierung",
    )
    tool(
        client,
        h,
        "save_conversation_summary",
        category="rueckrufwunsch",
        concern="Lackierung Wohnmobildach",
        summary="Information nicht in der Wissensbasis, Rückruf vereinbart.",
        next_steps="Rückruf durch Meister.",
    )
    conv = client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()
    assert conv["status"] == "offen" and conv["next_steps"] == "Rückruf durch Meister."
    assert len(conv["callback_requests"]) == 1


def test_at07_caller_changes_proposed_appointment(client, voice_session, staff_headers) -> None:
    """AT-07: Kunde möchte vorgeschlagenen Termin ändern -> Reservierung wird verschoben, alter Slot wieder frei."""
    _, h = voice_session
    first = future_slot(9, 30)
    created = tool(
        client,
        h,
        "create_appointment_request",
        customer_name="Paul Test",
        customer_phone="0461 123456",
        service_type="Reifenwechsel",
        requested_start=first.isoformat(),
    )
    new_start = first + timedelta(hours=4)
    res = tool(
        client,
        h,
        "reschedule_appointment_request",
        appointment_id=created["appointment_id"],
        new_start=new_start.isoformat(),
    )
    assert res["success"] is True

    appt = client.get(f"/api/appointments/{created['appointment_id']}", headers=staff_headers).json()
    assert appt["requested_start"].startswith(new_start.strftime("%Y-%m-%dT%H:%M"))
    free = tool(client, h, "check_availability", date_from=first.date().isoformat(), days=1, max_results=10)["slots"]
    assert first.strftime("%Y-%m-%dT%H:%M") in [s["start"] for s in free]


def test_at09_open_follow_up_keeps_conversation_open(client, voice_session, staff_headers) -> None:
    """AT-09 (aus manuellem Gesprächstest, DEF-011): Bot meldet resolved=true, obwohl ein Rückruf offen ist
    -> Gespräch bleibt 'offen', Endzeit wird gesetzt."""
    conv_id, h = voice_session
    tool(client, h, "create_callback_request", name="Tom Test", phone="0461 123456", reason="Lackierung Wohnmobil")
    tool(
        client,
        h,
        "save_conversation_summary",
        category="rueckrufwunsch",
        concern="Rückruf",
        summary="Rückruf vereinbart.",
        resolved=True,
    )
    conv = client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()
    assert conv["status"] == "offen"
    assert conv["ended_at"] is not None


def test_at10_stale_running_conversation_is_closed(client, db, staff_headers) -> None:
    """AT-10 (DEF-010): Gespräch ohne gemeldetes Ende wird nach 15 Minuten automatisch abgeschlossen."""
    from datetime import timedelta

    from app.core.time import now_local
    from app.models import Conversation
    from app.models.enums import ConversationChannel, ConversationStatus

    old = Conversation(
        channel=ConversationChannel.WEB,
        status=ConversationStatus.LAUFEND,
        started_at=now_local() - timedelta(minutes=20),
    )
    fresh = Conversation(channel=ConversationChannel.WEB, status=ConversationStatus.LAUFEND, started_at=now_local())
    db.add_all([old, fresh])
    db.commit()

    client.get("/api/dashboard/stats", headers=staff_headers)
    by_id = {c["id"]: c for c in client.get("/api/conversations", headers=staff_headers).json()}
    assert by_id[old.id]["status"] == "offen" and by_id[old.id]["ended_at"] is not None
    assert "Verbindung abgebrochen" in by_id[old.id]["summary"]
    assert by_id[fresh.id]["status"] == "laufend"


def test_at08_taken_slot_offers_alternatives(client, voice_session) -> None:
    """AT-08 (Ergänzung): gewünschtes Fenster bereits belegt -> Fehler + Alternativvorschläge."""
    _, h = voice_session
    start = future_slot(11, 30)
    tool(
        client,
        h,
        "create_appointment_request",
        customer_name="A Test",
        customer_phone="0461 123456",
        service_type="HU",
        requested_start=start.isoformat(),
    )
    res = tool(
        client,
        h,
        "create_appointment_request",
        customer_name="B Test",
        customer_phone="0461 654321",
        service_type="HU",
        requested_start=start.isoformat(),
    )
    assert res["success"] is False and res["error"] == "slot_unavailable"
    assert res["alternatives"] and all(a["start"] != start.strftime("%Y-%m-%dT%H:%M") for a in res["alternatives"])
