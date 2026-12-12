"""AT-24 bis AT-26: Zahnriemen oder Steuerkette (US-36)."""

from tests.acceptance.test_call_scenarios import tool


def _search(client, h, query: str) -> list[dict]:
    res = tool(client, h, "search_knowledge", query=query)
    assert res["found"] is True
    return res["results"]


def test_at24_timing_belt_interval_for_engine(client, voice_session) -> None:
    """AT-24: „Golf 7 2.0 TDI, wann Zahnriemen?“ -> Eintrag zum Golf mit Intervall und Hinweis aufs Serviceheft."""
    _, h = voice_session
    results = _search(client, h, "Wann muss beim Golf 7 2.0 TDI der Zahnriemen gewechselt werden?")
    assert results[0]["title"] == "Zahnriemen VW Golf"
    assert "210.000 km" in results[0]["content"] and "Serviceheft" in results[0]["content"]
    assert sum(r["title"].startswith(("Zahnriemen ", "Ölmenge ")) for r in results) == 1


def test_at25_chain_answer_for_brand(client, voice_session) -> None:
    """AT-25: „3er BMW, Steuerkette?“ -> BMW-Eintrag, der offen sagt, wofür die Quelle es belegt."""
    _, h = voice_session
    best = _search(client, h, "Ich habe einen 3er BMW, hat der eine Steuerkette?")[0]
    assert best["title"] == "Zahnriemen BMW"
    assert "Steuerkette" in best["content"] and "prüfen wir" in best["content"]


def test_at26_general_question_without_model(client, voice_session) -> None:
    """AT-26: Ohne Modell -> allgemeiner Eintrag, kein beliebiges Modell; keine erfundenen Preise."""
    _, h = voice_session
    titles = [r["title"] for r in _search(client, h, "Wann muss der Zahnriemen gewechselt werden?")]
    assert titles[0] == "Steuerkette oder Zahnriemen: Was ist der Unterschied?"
    assert not any(t.startswith("Zahnriemen ") for t in titles)
    price = _search(client, h, "Was kostet ein Zahnriemenwechsel?")[0]
    assert "Euro" not in price["content"]  # kein Preis in der Wissensbasis -> Bot darf keinen nennen
