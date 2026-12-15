"""Wissensbasis: Verwaltung und Suche.

Die Suche ist bewusst einfach und nachvollziehbar (keine Vektordatenbank):
Anfrage und Einträge werden normalisiert (Kleinschreibung, Umlaute, Stoppwörter
entfernt) und über Wortübereinstimmungen gewichtet bewertet:

* Titel:        3 Punkte je Treffer
* Schlüsselwort: 2 Punkte je Treffer
* Inhalt:       1 Punkt je Treffer

Teilwort-Treffer (z. B. "reifen" in "reifenwechsel") zählen zu 70 %.
Synonyme aus ``knowledge_synonyms`` („TÜV“ = „Hauptuntersuchung“) zählen zu 50 %, also weniger als ein
Teilwort-Treffer: Sie helfen, wenn ein Eintrag das genannte Wort gar nicht enthält, verschieben aber nicht
die Reihenfolge zwischen Einträgen, die es enthalten. Je Suchwort und Feld zählt nur der beste Treffer.
Hörfehler der Spracherkennung („Zahnrimen“, „Kuplung“) fängt eine Ähnlichkeitsregel ab (US-42): Wörter ab
7 Buchstaben, die mit demselben Buchstaben beginnen und sich um genau einen Buchstaben unterscheiden
(einer fehlt, einer zu viel oder einer anders), zählen wie ein Synonym zu 50 %.
Modell- und markenbezogene Einträge („Ölmenge …“, „Reifengrößen …“, „Wartungsintervall …“, „Zahnriemen …“) gibt es
viele. Von ihnen kommt nur der beste in das Ergebnis, damit bei „3er BMW Ölwechsel“ weder der 1er noch
die Reifengrößen des 3er den Preis des Ölwechsels verdrängen. Teilen sich mehrere Einträge einer Gruppe den
besten Wert, nennt die Frage kein bestimmtes Modell; dann entfällt die Gruppe, und allgemeine Einträge
(z. B. „Inspektion: Wann ist sie fällig?“) kommen nach vorn.
Gibt es keinen Treffer, wird eine leere Liste geliefert – der Sprachagent
muss dann offen sagen, dass er die Information nicht hat.
"""

import re

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import KnowledgeBaseEntry
from app.models.enums import KnowledgeCategory
from app.schemas.knowledge import KnowledgeEntryCreate, KnowledgeEntryUpdate
from app.services.knowledge_synonyms import synonyms_of

_UMLAUTS = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss"})

STOPWORDS = frozenset(
    """
    der die das den dem des ein eine einer eines einem einen und oder aber
    ich du er sie es wir ihr mir mich dir dich uns euch ihnen
    ist sind bin bist war waren wird werden wurde hat haben habe hast hatte
    kann koennen koennte konnte moechte moechten will wollen wuerde wuerden
    mal bitte gerne gern noch auch schon nur sehr so wie was wann wo wer
    welche welcher welches warum wieso weshalb wieviel viel
    mit bei von zu zum zur fuer auf an in im am aus nach ueber um vor
    nicht kein keine ja nein hallo guten tag danke frage fragen
    mein meine meinen meinem ihr ihre ihren ihrem sie ihnen
    da dann denn doch eigentlich etwa man
    """.split()
)

TITLE_WEIGHT, KEYWORD_WEIGHT, CONTENT_WEIGHT = 3.0, 2.0, 1.0
PARTIAL_FACTOR = 0.7
SYNONYM_FACTOR = 0.5
MIN_PARTIAL_LEN = 4
FUZZY_FACTOR = 0.5
MIN_FUZZY_LEN = 7
MODEL_GROUPS = ("Ölmenge ", "Reifengrößen ", "Wartungsintervall ", "Zahnriemen ")


def normalize(text: str) -> str:
    """Kleinschreibung und Umlaute ersetzen, damit „Öffnungszeiten“ auch „oeffnungszeiten“ findet."""
    return text.lower().translate(_UMLAUTS)


def tokenize(text: str) -> list[str]:
    """Normalisierte Wörter ohne Stoppwörter und ohne 1-Zeichen-Wörter.

    „C-Klasse“ und „C Klasse“ werden zu „cklasse“, sonst bliebe nur „klasse“ übrig und A-, C- und
    E-Klasse wären nicht zu unterscheiden.
    """
    text = re.sub(r"\b([a-z])[- ]klasse", r"\1klasse", normalize(text))
    return [t for t in re.findall(r"[a-z0-9]+", text) if len(t) > 1 and t not in STOPWORDS]


def one_edit_apart(a: str, b: str) -> bool:
    """True, wenn sich ``a`` und ``b`` um genau einen Buchstaben unterscheiden (ersetzt, fehlt oder zu viel)."""
    if a == b or abs(len(a) - len(b)) > 1:
        return False
    if len(a) > len(b):
        a, b = b, a
    i = 0
    while i < len(a) and a[i] == b[i]:
        i += 1
    if len(a) == len(b):
        return a[i + 1 :] == b[i + 1 :]  # ein Buchstabe ersetzt
    return a[i:] == b[i + 1 :]  # in b ein Buchstabe mehr


def _similar(query_token: str, tok: str) -> bool:
    """Hörfehler-Regel: lange Wörter, gleicher Anfangsbuchstabe, genau ein Buchstabe Unterschied."""
    return (
        len(query_token) >= MIN_FUZZY_LEN
        and len(tok) >= MIN_FUZZY_LEN
        and query_token[0] == tok[0]
        and one_edit_apart(query_token, tok)
    )


def _match_strength(query_token: str, field_tokens: set[str]) -> float:
    if query_token in field_tokens:
        return 1.0
    best = 0.0
    if len(query_token) >= MIN_PARTIAL_LEN:
        for tok in field_tokens:
            if len(tok) >= MIN_PARTIAL_LEN and (query_token in tok or tok in query_token):
                return PARTIAL_FACTOR
            if best < FUZZY_FACTOR and _similar(query_token, tok):
                best = FUZZY_FACTOR
    return best


def score_entry(query_tokens: list[str], entry: KnowledgeBaseEntry) -> float:
    """Relevanz eines Eintrags für die Suchbegriffe (Titel und Schlagwörter zählen mehr als Text)."""
    title = set(tokenize(entry.title))
    keywords = set(tokenize(entry.keywords or ""))
    content = set(tokenize(entry.content))
    score = 0.0
    for q in set(query_tokens):
        others = synonyms_of(q)
        for weight, field in ((TITLE_WEIGHT, title), (KEYWORD_WEIGHT, keywords), (CONTENT_WEIGHT, content)):
            direct = _match_strength(q, field)
            via_synonym = max((_match_strength(s, field) for s in others), default=0.0) * SYNONYM_FACTOR
            score += weight * max(direct, via_synonym)
    return score


def search(db: Session, query: str, limit: int = 3, min_score: float = 1.0) -> list[tuple[KnowledgeBaseEntry, float]]:
    """Liefert die besten aktiven Einträge zur Anfrage (absteigend nach Relevanz)."""
    tokens = tokenize(query)
    if not tokens:
        return []
    entries = db.scalars(select(KnowledgeBaseEntry).where(KnowledgeBaseEntry.is_active.is_(True)))
    scored = [(e, score_entry(tokens, e)) for e in entries]
    hits = [(e, round(s, 2)) for e, s in scored if s >= min_score]
    hits.sort(key=lambda h: (-h[1], h[0].id))
    return _best_per_model_group(hits)[:limit]


def _group(entry: KnowledgeBaseEntry) -> str | None:
    return next((g for g in MODEL_GROUPS if entry.title.startswith(g)), None)


def _best_per_model_group(hits: list[tuple[KnowledgeBaseEntry, float]]) -> list[tuple[KnowledgeBaseEntry, float]]:
    """Behält nur den besten Modell-Eintrag, und nur wenn er in seiner Gruppe eindeutig vorn liegt.

    Die Liste ist absteigend sortiert.
    """
    best: dict[str, list[float]] = {}
    for entry, score in hits:
        group = _group(entry)
        if group is not None:
            best.setdefault(group, []).append(score)
    unique_best = {g: scores[0] for g, scores in best.items() if len(scores) == 1 or scores[0] > scores[1]}
    kept, model_entry_taken = [], False
    for entry, score in hits:
        group = _group(entry)
        if group is not None:
            if group not in unique_best or model_entry_taken:
                continue
            model_entry_taken = True
        kept.append((entry, score))
    return kept


# --- CRUD -------------------------------------------------------------------


def list_entries(
    db: Session, q: str | None = None, category: KnowledgeCategory | None = None
) -> list[KnowledgeBaseEntry]:
    """Liste für das Dashboard (einfacher Textfilter, kein Ranking)."""
    stmt = select(KnowledgeBaseEntry)
    if category is not None:
        stmt = stmt.where(KnowledgeBaseEntry.category == category)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                KnowledgeBaseEntry.title.ilike(like),
                KnowledgeBaseEntry.content.ilike(like),
                KnowledgeBaseEntry.keywords.ilike(like),
            )
        )
    return list(db.scalars(stmt.order_by(KnowledgeBaseEntry.category, KnowledgeBaseEntry.title)))


def get_entry(db: Session, entry_id: int) -> KnowledgeBaseEntry:
    """Lädt einen Wissenseintrag. Wirft ``NotFoundError`` (HTTP 404)."""
    entry = db.get(KnowledgeBaseEntry, entry_id)
    if entry is None:
        raise NotFoundError("Wissenseintrag nicht gefunden.")
    return entry


def create_entry(db: Session, data: KnowledgeEntryCreate) -> KnowledgeBaseEntry:
    """Legt einen Wissenseintrag an."""
    entry = KnowledgeBaseEntry(**data.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def update_entry(db: Session, entry_id: int, data: KnowledgeEntryUpdate) -> KnowledgeBaseEntry:
    """Übernimmt geänderte Felder."""
    entry = get_entry(db, entry_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(entry, field, value)
    db.commit()
    db.refresh(entry)
    return entry


def delete_entry(db: Session, entry_id: int) -> None:
    """Löscht einen Wissenseintrag."""
    db.delete(get_entry(db, entry_id))
    db.commit()
