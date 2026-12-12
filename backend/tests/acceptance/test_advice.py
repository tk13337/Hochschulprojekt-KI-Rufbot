"""AT-18 bis AT-22: Ratgeberfragen am Telefon (US-35)."""

import pytest

from tests.acceptance.test_call_scenarios import tool


@pytest.mark.parametrize(
    ("question", "expected_title", "must_contain"),
    [
        # AT-18: Warnleuchte – rot heißt anhalten, keine Ferndiagnose
        (
            "Bei mir leuchtet die Motorkontrollleuchte gelb, kann ich weiterfahren?",
            "Warnleuchten im Cockpit: Was tun?",
            "nicht beurteilen",
        ),
        # AT-19: HU-Frist
        ("Wann muss ich mit meinem Neuwagen zum TÜV?", "Hauptuntersuchung: Wann ist sie fällig?", "nach drei Jahren"),
        # AT-20: Profil und Winterreifenpflicht
        (
            "Wie viel Profil brauchen Winterreifen?",
            "Reifenwechsel: Profil, Reifenalter und Winterreifenpflicht",
            "1,6 Millimeter",
        ),
        # AT-21: Garantie in der freien Werkstatt, auch wenn ein Modell genannt wird
        (
            "Ich habe einen Golf, verliere ich die Garantie, wenn ich bei euch zur Inspektion gehe?",
            "Herstellergarantie bei freier Werkstatt",
            "Herstellervorgaben",
        ),
        # AT-22: Unfall mit Schuld des Gegners
        (
            "Ich hatte einen Unfall, der andere war schuld. Wer zahlt den Gutachter?",
            "Unfallschaden: Versicherung und Ihre Rechte",
            "frei",
        ),
    ],
)
def test_at18_22_advice_questions(client, voice_session, question, expected_title, must_contain) -> None:
    _, h = voice_session
    res = tool(client, h, "search_knowledge", query=question)
    assert res["found"] is True
    best = res["results"][0]
    assert best["title"] == expected_title
    assert must_contain in best["content"]


def test_at23_service_interval_by_brand(client, voice_session) -> None:
    """AT-23: Mit Marke -> Intervall der Marke; ohne Marke -> allgemeine Antwort, keine zufällige Marke."""
    _, h = voice_session
    bmw = tool(client, h, "search_knowledge", query="Wann muss mein BMW zur Inspektion?")["results"]
    assert bmw[0]["title"] == "Wartungsintervall BMW"
    general = [
        r["title"] for r in tool(client, h, "search_knowledge", query="Wann muss ich zur Inspektion?")["results"]
    ]
    assert general[0] == "Inspektion: Wann ist sie fällig?"
    assert not any(t.startswith("Wartungsintervall") for t in general)
