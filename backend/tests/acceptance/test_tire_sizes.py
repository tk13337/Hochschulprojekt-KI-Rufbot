"""AT-15: Anrufer fragt nach der Reifengröße seines Modells (US-27)."""

from tests.acceptance.test_call_scenarios import tool


def test_at15_caller_asks_tire_size_for_model(client, voice_session) -> None:
    """AT-15: „Ich habe einen Golf …“ -> übliche Größen aus der Wissensbasis, mit Hinweis auf den Fahrzeugschein."""
    _, h = voice_session
    res = tool(client, h, "search_knowledge", query="Ich habe einen Golf, welche Reifengröße brauche ich?")
    assert res["found"] is True
    best = res["results"][0]
    assert best["title"] == "Reifengrößen VW Golf"
    assert "205/55 R16" in best["content"] and "Feld 15.1" in best["content"]


def test_at15b_tire_entries_do_not_displace_service_answers(client, voice_session) -> None:
    """AT-15b: Fragen zum Reifenwechsel selbst finden weiterhin Preis bzw. Ablauf zuerst."""
    _, h = voice_session
    price = tool(client, h, "search_knowledge", query="Was kostet ein Reifenwechsel?")
    assert price["results"][0]["title"] == "Preis Reifenwechsel"
