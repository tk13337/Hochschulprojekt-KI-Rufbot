"""Feste Synonymliste für die Wissenssuche (US-40).

Jede Gruppe enthält Wörter, die Anrufer für dieselbe Sache benutzen. Fragt jemand nach „TÜV“, findet die
Suche so auch einen Eintrag, der nur „Hauptuntersuchung“ nennt – ohne dass jedes Synonym in jedem Eintrag
als Schlüsselwort gepflegt werden muss. Die Wörter stehen in normalisierter Schreibweise (klein, ä → ae …),
jeweils als ein Wort.

Bewusst nur echte Synonyme: Wörter, die etwas Ähnliches, aber nicht dasselbe meinen (z. B. „Inspektion“ und
„Ölwechsel“), gehören nicht in eine Gruppe, sonst liefert die Suche den falschen Eintrag. Auch allgemeine Wörter
wie „Preis“/„kostet“ fehlen absichtlich: Sie kommen in vielen Einträgen vor und würden bei „Was kostet ein
Zahnriemenwechsel?“ den Preis einer anderen Leistung nach oben holen.
"""

SYNONYM_GROUPS: tuple[tuple[str, ...], ...] = (
    ("tuev", "tuv", "hu", "hauptuntersuchung"),
    ("au", "abgasuntersuchung"),
    ("bremsbelaege", "bremsbelag", "bremskloetze", "bremsklotz"),
    ("leihwagen", "ersatzwagen", "ersatzfahrzeug", "mietwagen", "leihauto", "ersatzauto"),
    ("oelwechsel", "oelservice"),
    ("reifenwechsel", "raederwechsel", "radwechsel", "reifenservice"),
    ("batterie", "akku", "autobatterie", "starterbatterie"),
    ("kostenvoranschlag", "kva"),
    ("klimaservice", "klimawartung", "klimaanlage"),
    ("einlagerung", "reifeneinlagerung", "reifenhotel", "einlagern"),
    ("ganzjahresreifen", "allwetterreifen"),
    ("bringservice", "holservice", "abholservice"),
    ("windschutzscheibe", "frontscheibe"),
    ("kuehlmittel", "kuehlwasser", "frostschutz"),
    ("scheibenwischer", "wischer", "wischblaetter"),
)

# Wort -> alle Wörter seiner Gruppe (einschließlich sich selbst)
SYNONYMS: dict[str, frozenset[str]] = {word: frozenset(group) for group in SYNONYM_GROUPS for word in group}


def synonyms_of(token: str) -> frozenset[str]:
    """Die anderen Wörter der Gruppe (leer, wenn das Wort in keiner Gruppe steht)."""
    return SYNONYMS.get(token, frozenset()) - {token}
