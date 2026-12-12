"""AT-17: Anrufer fragt beim Ölwechsel nach der Ölmenge seines Modells (US-34)."""

from tests.acceptance.test_call_scenarios import tool


def test_at17_caller_asks_oil_quantity_for_model(client, voice_session) -> None:
    """AT-17: „3er BMW, Ölwechsel, wie viel Liter?“ -> Ölmenge des 3er zuerst, mit Preis und Hinweis."""
    _, h = voice_session
    res = tool(
        client,
        h,
        "search_knowledge",
        query="Ich habe einen 3er BMW und will einen Ölwechsel machen. Wie viel Liter Öl braucht mein Motor?",
    )
    assert res["found"] is True
    titles = [r["title"] for r in res["results"]]
    assert titles[0] == "Ölmenge BMW 3er"
    assert not any(t.startswith("Ölmenge") for t in titles[1:])  # kein 1er oder 5er daneben
    best = res["results"][0]["content"]
    assert "320d" in best and "5,2 Liter" in best
    assert "Richtwerte" in best and "ab 79 Euro" in best


def test_at17b_oil_entries_do_not_displace_price_answer(client, voice_session) -> None:
    """AT-17b: Die reine Preisfrage findet weiter den Preis-Eintrag zuerst; mit Modell bleibt der Preis dabei."""
    _, h = voice_session
    assert tool(client, h, "search_knowledge", query="Was kostet ein Ölwechsel?")["results"][0]["title"] == (
        "Preis Ölwechsel"
    )
    titles = [r["title"] for r in tool(client, h, "search_knowledge", query="3er BMW Ölwechsel")["results"]]
    assert titles[0] == "Ölmenge BMW 3er" and "Preis Ölwechsel" in titles
