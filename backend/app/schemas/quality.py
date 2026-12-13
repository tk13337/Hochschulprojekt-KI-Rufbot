"""Schemas der Gesprächsauswertung und KI-Qualitätskontrolle (US-33)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel

CheckResult = Literal["ok", "hinweis", "problem", "nicht_zutreffend", "unbekannt"]
CheckKey = Literal["anliegen", "antwort", "termin", "uebernahme", "wissen"]
Rating = Literal["gut", "pruefen", "nicht_bewertet"]


class QualityCheck(BaseModel):
    """Ein Prüfpunkt, z. B. „Wurde das Anliegen erkannt?“, mit Ergebnis und Begründung."""

    key: CheckKey
    label: str
    result: CheckResult
    text: str


class ConversationQuality(BaseModel):
    """Bewertung eines Gesprächs: ``gut`` ohne Problem, ``pruefen`` bei mindestens einem Problem."""

    rating: Rating
    reason: str | None = None  # warum nicht bewertet
    checks: list[QualityCheck]


class CheckStats(BaseModel):
    """Anzahl der Ergebnisse eines Prüfpunkts über alle bewerteten Gespräche."""

    key: CheckKey
    label: str
    ok: int
    hinweis: int
    problem: int


class KnowledgeGap(BaseModel):
    """Frage, zu der die Wissensbasis nichts lieferte."""

    query: str
    count: int
    last_asked: datetime
    conversation_id: int
    # Findet die Suche inzwischen etwas (Eintrag angelegt oder Suchwort ergänzt, US-40)?
    answered_now: bool = False


class FlaggedConversation(BaseModel):
    """Gespräch mit mindestens einem Problem, zur Durchsicht."""

    conversation_id: int
    started_at: datetime
    caller_name: str | None
    concern: str | None
    problems: list[str]


class QualityOverview(BaseModel):
    """Auswertung aller KI-Gespräche eines Zeitraums."""

    days: int
    evaluated: int  # bewertete KI-Gespräche im Zeitraum
    good: int
    to_check: int
    handover: int  # Gespräche, bei denen ein Mitarbeiter übernehmen musste
    checks: list[CheckStats]
    knowledge_gaps: list[KnowledgeGap]
    flagged: list[FlaggedConversation]
