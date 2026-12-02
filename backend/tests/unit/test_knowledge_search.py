"""UT-KB: Wissensbasis-Suche (Unit-Ebene, mit Testunternehmen)."""

import pytest

from app.services.knowledge_service import search, tokenize


def test_tokenize_normalizes_umlauts_and_removes_stopwords() -> None:
    """UT-KB-01"""
    assert tokenize("Wann habt ihr am Samstag geöffnet?") == ["habt", "samstag", "geoeffnet"]


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Wann habt ihr am Samstag geöffnet?", "Öffnungszeiten"),  # UT-KB-02
        ("Was kostet ein Ölwechsel?", "Preis Ölwechsel"),  # UT-KB-03
        ("Macht ihr auch TÜV?", "Hauptuntersuchung (HU/TÜV)"),  # UT-KB-04
        ("Ich brauche einen Leihwagen", "Ersatzwagen"),  # UT-KB-05
        ("Wo seid ihr denn?", "Adresse und Anfahrt"),  # UT-KB-06
    ],
)
def test_search_returns_best_matching_entry(db, question: str, expected_title: str) -> None:
    hits = search(db, question)
    assert hits, f"Keine Treffer für: {question}"
    assert hits[0][0].title == expected_title


def test_search_returns_nothing_for_unknown_topic(db) -> None:
    """UT-KB-07: Unbekanntes Thema -> keine Treffer (Bot darf nichts erfinden)."""
    assert search(db, "Lackiert ihr auch Wohnmobildächer?") == []


def test_search_ignores_inactive_entries(db) -> None:
    """UT-KB-08"""
    entry = search(db, "Ölwechsel Preis")[0][0]
    entry.is_active = False
    db.commit()
    assert all(e.id != entry.id for e, _ in search(db, "Ölwechsel Preis"))


def test_search_with_only_stopwords_returns_nothing(db) -> None:
    """UT-KB-09"""
    assert search(db, "was ist denn das") == []
