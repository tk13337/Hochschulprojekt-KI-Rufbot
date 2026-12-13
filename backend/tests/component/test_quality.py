"""Gesprächsauswertung und KI-Qualitätskontrolle (US-33, ADR-16)."""

from app.core.security import VOICE_SCOPE, create_token
from app.models import ConversationToolCall
from app.models.enums import ConversationChannel
from app.services import conversation_service
from tests.conftest import future_slot

UNKNOWN = "Habt ihr einen Hubschrauberlandeplatz?"


def _call(db) -> tuple[int, dict[str, str]]:
    conv = conversation_service.start_conversation(db, ConversationChannel.WEB)
    return conv.id, {"Authorization": f"Bearer {create_token(str(conv.id), VOICE_SCOPE, 30)}"}


def tool(client, headers, name: str, /, **args) -> dict:
    res = client.post(f"/api/voice/tools/{name}", json=args, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def _summary(client, h, category: str, concern: str, resolved: bool = False, **extra) -> None:
    tool(
        client,
        h,
        "save_conversation_summary",
        category=category,
        concern=concern,
        summary=concern,
        resolved=resolved,
        **extra,
    )


def _quality(client, staff_headers, conv_id: int) -> tuple[str, dict[str, dict]]:
    res = client.get(f"/api/conversations/{conv_id}", headers=staff_headers)
    assert res.status_code == 200, res.text
    q = res.json()["quality"]
    return q["rating"], {c["key"]: c for c in q["checks"]}


def test_ct_qa_01_question_answered_from_knowledge_is_good(client, staff_headers, db) -> None:
    """CT-QA-01: Frage aus der Wissensbasis beantwortet, ohne Mitarbeiter erledigt -> „gut“."""
    conv_id, h = _call(db)
    assert tool(client, h, "search_knowledge", query="Öffnungszeiten Samstag")["found"] is True
    _summary(client, h, "allgemeine_frage", "Öffnungszeiten am Samstag", resolved=True)

    rating, checks = _quality(client, staff_headers, conv_id)
    assert rating == "gut"
    assert {k: c["result"] for k, c in checks.items()} == {
        "anliegen": "ok",
        "antwort": "ok",
        "termin": "nicht_zutreffend",
        "uebernahme": "ok",
        "wissen": "ok",
    }
    assert "Öffnungszeiten am Samstag" in checks["anliegen"]["text"]
    # Protokoll: Wissensfrage im Klartext, keine Kundendaten
    calls = db.query(ConversationToolCall).filter_by(conversation_id=conv_id).all()
    assert [(c.tool, c.ok, c.detail) for c in calls] == [
        ("search_knowledge", True, "Öffnungszeiten Samstag"),
        ("save_conversation_summary", True, None),
    ]


def test_ct_qa_02_knowledge_gap_and_handover(client, staff_headers, db) -> None:
    """CT-QA-02: Frage nicht in der Wissensbasis -> Wissenslücke, Rückruf -> Mitarbeiter muss übernehmen."""
    conv_id, h = _call(db)
    assert tool(client, h, "search_knowledge", query=UNKNOWN)["found"] is False
    tool(client, h, "create_callback_request", name="Hanna Heli", phone="0461 999111", reason="Landeplatz")
    _summary(client, h, "rueckrufwunsch", "Frage nach Landeplatz")

    rating, checks = _quality(client, staff_headers, conv_id)
    assert rating == "pruefen"
    assert checks["wissen"]["result"] == "problem" and UNKNOWN in checks["wissen"]["text"]
    assert checks["antwort"]["result"] == "hinweis"  # ehrlich gesagt und Rückruf angeboten
    assert checks["uebernahme"]["result"] == "hinweis" and "Rückrufwunsch" in checks["uebernahme"]["text"]

    # Dieselbe Frage in einem zweiten Gespräch (andere Schreibweise) wird zusammengezählt
    _, h2 = _call(db)
    tool(client, h2, "search_knowledge", query=UNKNOWN.upper())
    _summary(client, h2, "allgemeine_frage", "Landeplatz")
    data = client.get("/api/quality", headers=staff_headers).json()
    assert [(g["query"].lower(), g["count"]) for g in data["knowledge_gaps"]] == [(UNKNOWN.lower(), 2)]


def test_ct_qa_03_appointment_after_failed_attempt(client, staff_headers, db) -> None:
    """CT-QA-03: Termin erst nach Fehlversuch aufgenommen -> Hinweis mit Fehlercode; Bestätigung durch Mitarbeiter."""
    conv_id, h = _call(db)
    bad = tool(
        client, h, "create_appointment_request", customer_name="Udo Uhr", customer_phone="12", service_type="Inspektion"
    )
    assert bad["success"] is False
    ok = tool(
        client,
        h,
        "create_appointment_request",
        customer_name="Udo Uhr",
        customer_phone="0461 123123",
        service_type="Inspektion",
        requested_start=future_slot(9, 0).strftime("%Y-%m-%dT%H:%M"),
    )
    assert ok["success"] is True
    _summary(client, h, "terminwunsch", "Inspektion")

    rating, checks = _quality(client, staff_headers, conv_id)
    assert rating == "gut"
    assert checks["termin"]["result"] == "hinweis"
    assert "mit Zeitfenster" in checks["termin"]["text"] and "ungültige Telefonnummer" in checks["termin"]["text"]
    assert checks["uebernahme"]["result"] == "hinweis" and "bestätigt" in checks["uebernahme"]["text"]
    assert checks["antwort"]["result"] == "nicht_zutreffend"


def test_ct_qa_04_problems_overview_and_cleanup(client, staff_headers, db) -> None:
    """CT-QA-04: Terminwunsch ohne Anfrage und abgebrochenes Gespräch -> Problem; Übersicht; Löschen mit Gespräch."""
    no_appt, h = _call(db)
    _summary(client, h, "terminwunsch", "Wollte Termin für Ölwechsel")
    aborted, h2 = _call(db)
    tool(client, h2, "check_availability")
    client.post("/api/voice/session/end", headers=h2)
    manual = client.post("/api/conversations", json={"caller_name": "Telefon"}, headers=staff_headers).json()

    _, checks = _quality(client, staff_headers, no_appt)
    assert checks["termin"]["result"] == "problem"
    _, checks = _quality(client, staff_headers, aborted)
    assert checks["anliegen"]["result"] == "problem"
    assert client.get(f"/api/conversations/{manual['id']}", headers=staff_headers).json()["quality"]["rating"] == (
        "nicht_bewertet"
    )

    data = client.get("/api/quality", params={"days": 7}, headers=staff_headers).json()
    assert (data["evaluated"], data["good"], data["to_check"]) == (2, 0, 2)
    assert {f["conversation_id"] for f in data["flagged"]} == {no_appt, aborted}
    termin = next(c for c in data["checks"] if c["key"] == "termin")
    assert (termin["ok"], termin["problem"]) == (0, 1)
    assert client.get("/api/quality", params={"days": 5}, headers=staff_headers).status_code == 422
    assert client.get("/api/quality").status_code == 401

    client.delete(f"/api/conversations/{aborted}", headers=staff_headers)
    assert db.query(ConversationToolCall).filter_by(conversation_id=aborted).count() == 0


def test_ct_qa_05_gap_closed_by_adding_keyword(client, staff_headers, admin_headers, db) -> None:
    """CT-QA-05: Wissenslücke als Suchwort an einen Eintrag gehängt -> beim nächsten Anruf gefunden (US-40)."""
    _, h = _call(db)
    tool(client, h, "search_knowledge", query=UNKNOWN)
    _summary(client, h, "allgemeine_frage", "Landeplatz")
    gap = client.get("/api/quality", headers=staff_headers).json()["knowledge_gaps"][0]
    assert gap["answered_now"] is False

    entry = client.get("/api/knowledge", params={"q": "Anfahrt"}, headers=admin_headers).json()[0]
    keywords = f"{entry['keywords']}, {gap['query']}"
    assert client.patch(f"/api/knowledge/{entry['id']}", json={"keywords": keywords}, headers=admin_headers).is_success

    gap = client.get("/api/quality", headers=staff_headers).json()["knowledge_gaps"][0]
    assert gap["answered_now"] is True
    _, h2 = _call(db)
    assert tool(client, h2, "search_knowledge", query=UNKNOWN)["found"] is True
