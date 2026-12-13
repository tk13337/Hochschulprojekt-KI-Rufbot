"""Gesprächsauswertung und KI-Qualitätskontrolle (US-33, ADR-16).

Nach jedem KI-Gespräch wird regelbasiert geprüft, ob das Anliegen erkannt, passend geantwortet,
ein Termin korrekt aufgenommen wurde, ob ein Mitarbeiter übernehmen muss und ob die Wissensbasis
ausreichte. Grundlage sind die protokollierten Werkzeug-Aufrufe der KI (``ConversationToolCall``)
und die daraus entstandenen Vorgänge – es wird kein zusätzliches Sprachmodell aufgerufen.
Die Bewertung wird beim Lesen berechnet und ist deshalb immer aktuell.
"""

from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation, ConversationToolCall
from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus
from app.schemas.quality import (
    CheckStats,
    ConversationQuality,
    FlaggedConversation,
    KnowledgeGap,
    QualityCheck,
    QualityOverview,
)
from app.services import knowledge_service
from app.services.conversation_service import STALE_SUMMARY

LABELS = {
    "anliegen": "Anliegen erkannt",
    "antwort": "Passende Antwort gegeben",
    "termin": "Termin korrekt aufgenommen",
    "uebernahme": "Ohne Mitarbeiter erledigt",
    "wissen": "Wissensbasis ausreichend",
}
CATEGORY_TEXT = {
    ConversationCategory.ALLGEMEINE_FRAGE: "Allgemeine Frage",
    ConversationCategory.TERMINWUNSCH: "Terminwunsch",
    ConversationCategory.RUECKRUFWUNSCH: "Rückrufwunsch",
    ConversationCategory.SONSTIGES: "Sonstiges",
}
ERROR_TEXT = {
    "invalid_phone": "ungültige Telefonnummer",
    "missing_name": "Name fehlte",
    "invalid_email": "ungültige E-Mail-Adresse",
    "invalid_date": "Datum nicht lesbar",
    "outside_opening_hours": "Zeit außerhalb der Öffnungszeiten",
    "slot_unavailable": "Zeitfenster belegt",
    "invalid_arguments": "Pflichtangaben fehlten",
}
NO_LOG = "Keine Werkzeug-Aufrufe protokolliert (Gespräch vor Einführung der Prüfung oder abgebrochen)."
MAX_FLAGGED = 20
MAX_GAPS = 15


def _check(key: str, result: str, text: str) -> QualityCheck:
    return QualityCheck(key=key, label=LABELS[key], result=result, text=text)  # type: ignore[arg-type]


def _quote(texts: list[str]) -> str:
    return ", ".join(f"„{t}“" for t in texts)


@dataclass
class _Facts:
    """Aus einem Gespräch abgeleitete Angaben, die alle fünf Prüfungen gemeinsam nutzen."""

    conv: Conversation
    logged: bool
    searches: list[ConversationToolCall]
    missed: list[str]
    appt_calls: list[ConversationToolCall]
    failed_appt: list[str]
    appts: list[AppointmentRequest]
    callbacks: list[CallbackRequest]
    aborted: bool

    @classmethod
    def of(cls, conv: Conversation) -> "_Facts":
        """Sammelt Werkzeug-Aufrufe, Fehlversuche und entstandene Vorgänge eines Gesprächs."""
        calls = list(conv.tool_calls)
        searches = [c for c in calls if c.tool == "search_knowledge"]
        appt_calls = [c for c in calls if c.tool == "create_appointment_request"]
        return cls(
            conv=conv,
            logged=bool(calls),
            searches=searches,
            missed=[c.detail or "(ohne Text)" for c in searches if not c.ok],
            appt_calls=appt_calls,
            failed_appt=[
                ERROR_TEXT.get(c.detail or "", c.detail or "unbekannter Fehler") for c in appt_calls if not c.ok
            ],
            appts=list(conv.appointment_requests),
            callbacks=list(conv.callback_requests),
            aborted=conv.summary == STALE_SUMMARY,
        )


def _check_concern(f: _Facts) -> QualityCheck:
    """Prüfung 1: Wurde das Anliegen erkannt und dokumentiert?"""
    if f.conv.concern and not f.aborted:
        return _check("anliegen", "ok", f"{CATEGORY_TEXT[f.conv.category]}: {f.conv.concern}")
    return _check("anliegen", "problem", "Kein Gesprächsabschluss – das Anliegen wurde nicht dokumentiert.")


def _check_answer(f: _Facts) -> QualityCheck:
    """Prüfung 2: Wurden Sachfragen mit Belegen aus der Wissensbasis beantwortet?"""
    total, missed = len(f.searches), len(f.missed)
    if not f.logged:
        return _check("antwort", "unbekannt", NO_LOG)
    if total and not missed:
        return _check("antwort", "ok", f"Antwort aus der Wissensbasis belegt ({total} Suche(n)).")
    if total and missed < total:
        return _check("antwort", "hinweis", f"{total - missed} von {total} Fragen belegt beantwortet.")
    if total and f.callbacks:
        return _check("antwort", "hinweis", "Keine Information vorhanden – ehrlich gesagt, Rückruf aufgenommen.")
    if total:
        return _check("antwort", "problem", "Keine Frage konnte aus der Wissensbasis beantwortet werden.")
    if f.conv.category == ConversationCategory.ALLGEMEINE_FRAGE:
        return _check("antwort", "problem", "Sachfrage ohne Nachschlagen in der Wissensbasis beantwortet.")
    return _check("antwort", "nicht_zutreffend", "Keine Sachfrage im Gespräch.")


def _check_appointment(f: _Facts) -> QualityCheck:
    """Prüfung 3: Wurde ein Terminwunsch als Terminanfrage gespeichert, und mit wie vielen Fehlversuchen?"""
    if not (f.conv.category == ConversationCategory.TERMINWUNSCH or f.appt_calls or f.appts):
        return _check("termin", "nicht_zutreffend", "Kein Terminwunsch.")
    failures = f"{len(f.failed_appt)} Fehlversuch(en): {', '.join(f.failed_appt)}"
    if not f.appts:
        text = "Terminwunsch erkannt, aber keine Terminanfrage gespeichert"
        return _check("termin", "problem", text + (f" ({failures})" if f.failed_appt else "") + ".")
    a = f.appts[0]
    text = f"Terminanfrage {a.reference_code or f'#{a.id}'} ({a.service_type}) "
    text += "mit Zeitfenster aufgenommen" if a.requested_start else "ohne konkretes Zeitfenster aufgenommen"
    if f.failed_appt:
        return _check("termin", "hinweis", f"{text}, erst nach {failures}.")
    return _check("termin", "ok", text + ".")


def _check_handover(f: _Facts) -> QualityCheck:
    """Prüfung 4: Muss ein Mitarbeiter übernehmen (Rückruf, unbestätigter Termin, Abbruch, offene Frage)?"""
    booked_direct = any(c.ok and c.detail == "direkt_gebucht" for c in f.appt_calls)
    reasons = []
    if f.callbacks:
        reasons.append("Rückrufwunsch aufgenommen")
    if f.appts and not booked_direct:
        reasons.append("Terminanfrage muss bestätigt werden")
    if f.aborted:
        reasons.append("Gespräch abgebrochen")
    elif not reasons and f.conv.status == ConversationStatus.OFFEN:
        steps = f.conv.next_steps
        reasons.append(f"nächste Schritte: {steps}" if steps else "Anliegen nicht abschließend geklärt")
    if reasons:
        return _check("uebernahme", "hinweis", "Mitarbeiter muss übernehmen – " + "; ".join(reasons) + ".")
    return _check("uebernahme", "ok", "Von der KI vollständig erledigt.")


def _check_knowledge(f: _Facts) -> QualityCheck:
    """Prüfung 5: Enthielt die Wissensbasis Antworten auf alle gestellten Fragen?"""
    if not f.logged:
        return _check("wissen", "unbekannt", NO_LOG)
    if not f.searches:
        return _check("wissen", "nicht_zutreffend", "Keine Wissensfrage gestellt.")
    if not f.missed:
        return _check("wissen", "ok", "Alle Fragen waren in der Wissensbasis enthalten.")
    return _check("wissen", "problem", f"Keine Information zu: {_quote(f.missed)}.")


CHECKS = (_check_concern, _check_answer, _check_appointment, _check_handover, _check_knowledge)


def evaluate(conv: Conversation) -> ConversationQuality:
    """Bewertet ein Gespräch anhand der Werkzeug-Aufrufe und der entstandenen Vorgänge.

    Manuell erfasste und noch laufende Gespräche werden nicht bewertet. Sonst ergibt jede der fünf
    Prüfungen ein Ergebnis; ein einziges „problem“ führt zur Gesamtbewertung „pruefen“.
    """
    if conv.channel == ConversationChannel.MANUELL:
        return ConversationQuality(rating="nicht_bewertet", reason="Manuell erfasst – kein KI-Gespräch.", checks=[])
    if conv.status == ConversationStatus.LAUFEND:
        return ConversationQuality(rating="nicht_bewertet", reason="Das Gespräch läuft noch.", checks=[])
    facts = _Facts.of(conv)
    checks = [check(facts) for check in CHECKS]
    rating = "pruefen" if any(c.result == "problem" for c in checks) else "gut"
    return ConversationQuality(rating=rating, checks=checks)


def overview(db: Session, days: int = 30, now: datetime | None = None) -> QualityOverview:
    """Auswertung aller KI-Gespräche der letzten ``days`` Tage mit Wissenslücken und Gesprächen zur Prüfung."""
    now = now or now_local()
    convs = db.scalars(
        select(Conversation)
        .where(
            Conversation.started_at >= now - timedelta(days=days), Conversation.channel != ConversationChannel.MANUELL
        )
        .options(
            selectinload(Conversation.tool_calls),
            selectinload(Conversation.appointment_requests),
            selectinload(Conversation.callback_requests),
        )
        .order_by(Conversation.started_at.desc())
    ).all()

    stats = {k: Counter() for k in LABELS}
    good = to_check = handover = evaluated = 0
    flagged: list[FlaggedConversation] = []
    gaps: dict[str, dict] = {}
    for conv in convs:
        q = evaluate(conv)
        if q.rating == "nicht_bewertet":
            continue
        evaluated += 1
        for c in q.checks:
            stats[c.key][c.result] += 1
        if q.rating == "gut":
            good += 1
        else:
            to_check += 1
            if len(flagged) < MAX_FLAGGED:
                flagged.append(
                    FlaggedConversation(
                        conversation_id=conv.id,
                        started_at=conv.started_at,
                        caller_name=conv.caller_name,
                        concern=conv.concern,
                        problems=[c.label for c in q.checks if c.result == "problem"],
                    )
                )
        if any(c.key == "uebernahme" and c.result == "hinweis" for c in q.checks):
            handover += 1
        for call in conv.tool_calls:
            if call.tool == "search_knowledge" and not call.ok and call.detail:
                key = " ".join(call.detail.lower().split())
                gap = gaps.setdefault(key, {"query": call.detail, "count": 0, "last": call.created_at, "conv": conv.id})
                gap["count"] += 1
                if call.created_at >= gap["last"]:
                    gap["last"], gap["conv"] = call.created_at, conv.id

    knowledge_gaps = sorted(
        (
            KnowledgeGap(query=g["query"], count=g["count"], last_asked=g["last"], conversation_id=g["conv"])
            for g in gaps.values()
        ),
        key=lambda g: (g.count, g.last_asked),
        reverse=True,
    )[:MAX_GAPS]
    for gap in knowledge_gaps:  # dieselbe Suche wie im Gespräch: zeigt, ob die Lücke inzwischen geschlossen ist
        gap.answered_now = bool(knowledge_service.search(db, gap.query))
    return QualityOverview(
        days=days,
        evaluated=evaluated,
        good=good,
        to_check=to_check,
        handover=handover,
        checks=[
            CheckStats(key=k, label=LABELS[k], ok=s["ok"], hinweis=s["hinweis"], problem=s["problem"])  # type: ignore[arg-type]
            for k, s in stats.items()
        ],
        knowledge_gaps=knowledge_gaps,
        flagged=flagged,
    )
