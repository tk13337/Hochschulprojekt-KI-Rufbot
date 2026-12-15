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


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Was muss ich zur Inspektion mitbringen?", "Inspektion: Was bitte mitbringen?"),  # UT-KB-10
        ("Wie lange dauert ein Reifenwechsel?", "Reifenwechsel: Ablauf und Dauer"),  # UT-KB-11
        ("Wie lange dauert die Inspektion?", "Inspektion: Ablauf und Dauer"),  # UT-KB-12
        ("Meine Bremse quietscht", "Bremsenservice"),  # UT-KB-13
        ("Was kostet ein Bremsbelagwechsel?", "Preis Bremsenservice"),  # UT-KB-14
        ("Mein Auto springt nicht an", "Batterie-Check und Batteriewechsel"),  # UT-KB-15
        ("Ich hatte einen Unfall, wie läuft das ab?", "Unfallschaden: Ablauf"),  # UT-KB-17
        ("Die Klimaanlage riecht muffig", "Klimaservice: Was wird gemacht?"),  # UT-KB-18
    ],
)
def test_detail_questions_find_detail_entries(db, question: str, expected_title: str) -> None:
    """Leistungsdetails: typische Detailfragen von Anrufern landen beim passenden Eintrag."""
    hits = search(db, question)
    assert hits, f"Keine Treffer für: {question}"
    assert hits[0][0].title == expected_title, [h[0].title for h in hits]


def test_price_question_still_prefers_price_entry(db) -> None:
    """UT-KB-19: Mit den Detail-Einträgen bleibt bei Preisfragen der Preis-Eintrag vorn."""
    titles = [e.title for e, _ in search(db, "Was kostet ein Ölwechsel?")]
    assert titles[0] == "Preis Ölwechsel"
    assert "Ölwechsel: Ablauf und Dauer" in titles  # Details als Zusatzinformation


def test_seeding_adds_missing_entries_without_overwriting(db) -> None:
    """UT-KB-20: Einspielen ergänzt nur Fehlendes; Änderungen der Mitarbeiter bleiben erhalten."""
    from sqlalchemy import select

    from app.models import KnowledgeBaseEntry
    from app.seed import seed_knowledge

    edited = db.scalars(select(KnowledgeBaseEntry).where(KnowledgeBaseEntry.title == "Bremsenservice")).one()
    edited.content = "Vom Mitarbeiter angepasst."
    removed = db.scalars(select(KnowledgeBaseEntry).where(KnowledgeBaseEntry.title == "Preis Batterie")).one()
    db.delete(removed)
    db.commit()

    assert seed_knowledge(db) == 1  # nur der fehlende Eintrag
    db.commit()
    assert db.get(KnowledgeBaseEntry, edited.id).content == "Vom Mitarbeiter angepasst."
    assert seed_knowledge(db) == 0


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Könnt ihr mein Auto abholen?", "Hol- und Bringservice"),  # UT-KB-16
        ("Wann kann ich mein Auto abholen?", "Fahrzeugabgabe und Abholung"),  # UT-KB-21
    ],
)
def test_ambiguous_question_returns_both_meanings(db, question: str, expected_title: str) -> None:
    """Bekannte Grenze der Wortsuche: „ihr holt ab“ und „ich hole ab“ unterscheiden sich nur in
    Füllwörtern. Beide passenden Einträge müssen unter den 3 Treffern sein, die der Bot erhält –
    das Sprachmodell wählt anhand des ganzen Satzes."""
    titles = [e.title for e, _ in search(db, question)]
    assert expected_title in titles, titles


def test_model_entries_keep_only_best_of_each_group(db) -> None:
    """UT-KB-22: Von vielen Modell-Einträgen derselben Art kommt nur der passende in das Ergebnis."""
    titles = [e.title for e, _ in search(db, "Wie viel Öl braucht ein Golf 7 2.0 TDI?")]
    assert titles[0] == "Ölmenge VW Golf"
    assert sum(t.startswith("Ölmenge") for t in titles) == 1


def test_letter_classes_are_told_apart() -> None:
    """UT-KB-23: „C-Klasse“ und „C Klasse“ bleiben unterscheidbar von A- und E-Klasse."""
    assert "cklasse" in tokenize("Meine C-Klasse")
    assert "cklasse" in tokenize("C Klasse") and "aklasse" in tokenize("Mercedes A-Klasse")


def test_mercedes_class_question_finds_the_right_class(db) -> None:
    """UT-KB-24"""
    assert search(db, "Ich habe eine C-Klasse, wie viel Öl?")[0][0].title == "Ölmenge Mercedes C-Klasse"


def test_model_group_without_clear_winner_is_left_out(db) -> None:
    """UT-KB-25: Nennt die Frage kein bestimmtes Modell, kommt kein beliebiger Modell-Eintrag nach vorn."""
    titles = [e.title for e, _ in search(db, "Welche Reifengröße hat mein Auto?")]
    assert titles[0] == "Welche Reifengröße hat mein Auto?"
    assert not any(t.startswith("Reifengrößen ") for t in titles)


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Was kosten neue Bremsklötze vorne?", "Preis Bremsenservice"),
        ("Macht ihr Ölservice?", "Preis Ölwechsel"),
        ("Kann ich einen KVA bekommen?", "Kostenvoranschlag"),
        ("Habt ihr ein Leihauto?", "Ersatzwagen"),
        ("Mein Akku ist leer", "Batterie-Check und Batteriewechsel"),
    ],
)
def test_synonyms_find_entries_without_the_word(db, question: str, expected_title: str) -> None:
    """UT-KB-26: Synonyme (US-40) – Frage nutzt ein Wort, das im Eintrag nicht vorkommt."""
    assert search(db, question)[0][0].title == expected_title


def test_synonym_counts_less_than_the_word_itself(db) -> None:
    """UT-KB-27: Eintrag nur mit „Hauptuntersuchung“ wird bei „TÜV“ gefunden; der Eintrag mit „TÜV“ bleibt vorn."""
    from app.models import KnowledgeBaseEntry
    from app.models.enums import KnowledgeCategory

    db.add(
        KnowledgeBaseEntry(
            category=KnowledgeCategory.FAQ,
            title="Hauptuntersuchung am Samstag",
            content="Samstags nehmen wir keine Hauptuntersuchung ab.",
            keywords="",
            is_active=True,
        )
    )
    db.commit()
    titles = [e.title for e, _ in search(db, "TÜV am Samstag")]
    assert "Hauptuntersuchung am Samstag" in titles
    assert titles[0] == "Hauptuntersuchung am Samstag"  # Samstag + Synonym schlägt Einträge ohne Samstag
    assert search(db, "Macht ihr auch TÜV?")[0][0].title == "Hauptuntersuchung (HU/TÜV)"


def test_synonym_groups_are_normalized_and_disjoint() -> None:
    """UT-KB-28: Jedes Wort der Synonymliste ist normalisiert, ein Wort und steht in genau einer Gruppe."""
    from app.services.knowledge_synonyms import SYNONYM_GROUPS

    words = [w for group in SYNONYM_GROUPS for w in group]
    assert len(words) == len(set(words))
    assert all(tokenize(w) == [w] for w in words)


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Was kostet eine Inspecktion?", "Preis Inspektion"),  # ein Buchstabe zu viel
        ("Habt ihr einen Ersatzwagn?", "Ersatzwagen"),  # ein Buchstabe fehlt
        ("Wann muss der Zahnrimen gewechselt werden?", "Steuerkette oder Zahnriemen: Was ist der Unterschied?"),
    ],
)
def test_misheard_word_still_finds_entry(db, question: str, expected_title: str) -> None:
    """UT-KB-29: Hörfehler der Spracherkennung (ein Buchstabe Unterschied) finden den richtigen Eintrag (US-42)."""
    assert search(db, question)[0][0].title == expected_title


def test_one_edit_apart_rule() -> None:
    """UT-KB-30: Genau ein Buchstabe ersetzt, fehlend oder zu viel; zwei Unterschiede oder gleich zählen nicht."""
    from app.services.knowledge_service import _similar, one_edit_apart

    assert one_edit_apart("zahnrimen", "zahnriemen") and one_edit_apart("zahnriemen", "zahnrimen")
    assert one_edit_apart("inspektion", "inspection")
    assert not one_edit_apart("oelwexel", "oelwechsel")  # zwei Unterschiede
    assert not one_edit_apart("bremse", "bremse")
    assert not _similar("reifen", "reifer")  # kurze Wörter: zu viele Verwechslungen
    assert not _similar("zahnriemen", "bahnriemen")  # anderer Anfangsbuchstabe


def test_misheard_word_counts_less_than_exact_word(db) -> None:
    """UT-KB-31: Ein Hörfehler zählt weniger als das richtige Wort, die Reihenfolge exakter Treffer bleibt."""
    exact = search(db, "Was kostet eine Inspektion?")
    misheard = search(db, "Was kostet eine Inspecktion?")
    assert exact[0][0].title == misheard[0][0].title == "Preis Inspektion"
    assert misheard[0][1] < exact[0][1]
