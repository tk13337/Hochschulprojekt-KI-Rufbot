"""CT-TOOL: Agent-Tools über die API mit Gesprächs-Token (Komponenten-Ebene)."""

from tests.conftest import future_slot


def call(client, headers, tool: str, /, **args):
    res = client.post(f"/api/voice/tools/{tool}", json=args, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_tools_require_voice_token(client, staff_headers) -> None:
    """CT-TOOL-01: Mitarbeiter-Token oder kein Token -> 401."""
    assert client.post("/api/voice/tools/search_knowledge", json={"query": "x"}).status_code == 401
    assert (
        client.post("/api/voice/tools/search_knowledge", json={"query": "x"}, headers=staff_headers).status_code == 401
    )


def test_tool_definitions_are_public_and_complete(client) -> None:
    """CT-TOOL-02"""
    names = {t["name"] for t in client.get("/api/voice/tools").json()}
    assert names == {
        "search_knowledge",
        "check_availability",
        "create_appointment_request",
        "reschedule_appointment_request",
        "create_callback_request",
        "save_conversation_summary",
    }


def test_every_tool_parameter_has_description() -> None:
    """CT-TOOL-07: ElevenLabs lehnt Tool-Parameter ohne Beschreibung ab (422, siehe DEF-008)."""
    from app.voice.tools import TOOL_DEFINITIONS

    for tool in TOOL_DEFINITIONS:
        for name, schema in tool["parameters"]["properties"].items():
            assert schema.get("description"), f"{tool['name']}.{name} hat keine Beschreibung"


def test_unknown_tool_and_missing_args(client, voice_session) -> None:
    """CT-TOOL-03"""
    _, h = voice_session
    assert call(client, h, "delete_everything")["error"] == "unknown_tool"
    assert call(client, h, "create_callback_request", name="Max")["error"] == "invalid_arguments"


def test_check_availability_returns_labeled_slots(client, voice_session) -> None:
    """CT-TOOL-04"""
    _, h = voice_session
    res = call(client, h, "check_availability", date_from=future_slot().date().isoformat(), days=1, max_results=3)
    assert res["success"] and len(res["slots"]) == 3
    assert "Uhr" in res["slots"][0]["label"]


def test_appointment_outside_opening_hours(client, voice_session) -> None:
    """CT-TOOL-05"""
    _, h = voice_session
    late = future_slot(19, 0)
    res = call(
        client,
        h,
        "create_appointment_request",
        customer_name="Ina",
        customer_phone="0461 123456",
        service_type="Inspektion",
        requested_start=late.isoformat(),
    )
    assert res["error"] == "outside_opening_hours"


def test_reschedule_only_within_own_conversation(client, db) -> None:
    """CT-TOOL-06: ein Gespräch darf keine fremden Anfragen ändern."""
    from app.core.security import VOICE_SCOPE, create_token
    from app.models.enums import ConversationChannel
    from app.services.conversation_service import start_conversation

    a = start_conversation(db, ConversationChannel.WEB)
    b = start_conversation(db, ConversationChannel.WEB)
    ha = {"Authorization": f"Bearer {create_token(str(a.id), VOICE_SCOPE, 5)}"}
    hb = {"Authorization": f"Bearer {create_token(str(b.id), VOICE_SCOPE, 5)}"}
    created = call(
        client,
        ha,
        "create_appointment_request",
        customer_name="Jan",
        customer_phone="0461 123456",
        service_type="Ölwechsel",
        requested_start=future_slot().isoformat(),
    )
    res = call(
        client,
        hb,
        "reschedule_appointment_request",
        appointment_id=created["appointment_id"],
        new_start=future_slot(14, 30).isoformat(),
    )
    assert res["error"] == "not_found"


def test_ct_tool_urg_01_bot_marks_urgent_callback_and_conversation(client, voice_session, staff_headers) -> None:
    """CT-TOOL-URG-01: „springt nicht an“ ohne KI-Angabe -> Rückruf und Gespräch „Dringend“, Verlauf „KI-Assistent“."""
    conv_id, h = voice_session
    res = call(
        client, h, "create_callback_request", name="Paul Panne", phone="0461 123456", reason="Auto springt nicht an"
    )
    cb = client.get(f"/api/callbacks/{res['callback_id']}", headers=staff_headers).json()
    assert cb["marker"] == "dringend"
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["marker"] == "dringend"
    log = client.get(f"/api/activity/callback/{cb['id']}", headers=staff_headers).json()
    assert ("Markierung gesetzt: Dringend", "KI-Assistent") in [(e["message"], e["actor"]) for e in log]


def test_ct_tool_urg_02_ai_statement_and_ordinary_requests(client, voice_session, staff_headers) -> None:
    """CT-TOOL-URG-02: Angabe der KI markiert die Terminanfrage; ein normaler Termin bleibt ohne Markierung."""
    _, h = voice_session
    body = {"customer_name": "Uwe Unfall", "customer_phone": "0461 223344", "service_type": "Karosserie"}
    res = call(client, h, "create_appointment_request", **body, urgency="unfall_versicherung")
    assert client.get(f"/api/appointments/{res['appointment_id']}", headers=staff_headers).json()["marker"] == (
        "unfall_versicherung"
    )
    res = call(client, h, "create_appointment_request", **{**body, "service_type": "Inspektion"})
    assert client.get(f"/api/appointments/{res['appointment_id']}", headers=staff_headers).json()["marker"] is None


def test_ct_tool_urg_03_staff_marker_is_kept(client, voice_session, staff_headers) -> None:
    """CT-TOOL-URG-03: Eine Markierung, die ein Mitarbeiter am Gespräch gesetzt hat, überschreibt der Bot nicht."""
    conv_id, h = voice_session
    client.patch(f"/api/conversations/{conv_id}", json={"marker": "rueckfrage_kunde"}, headers=staff_headers)
    call(client, h, "save_conversation_summary", category="sonstiges", concern="Unfallschaden", summary="Auffahrunfall")
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["marker"] == "rueckfrage_kunde"
