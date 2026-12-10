"""Gesprächsauswertung und KI-Qualitätskontrolle (US-33, ADR-16).

Nach jedem KI-Gespräch wird regelbasiert geprüft, ob das Anliegen erkannt, passend geantwortet,
ein Termin korrekt aufgenommen wurde, ob ein Mitarbeiter übernehmen muss und ob die Wissensbasis
ausreichte. Grundlage sind die protokollierten Werkzeug-Aufrufe der KI (``ConversationToolCall``)
und die daraus entstandenen Vorgänge – es wird kein zusätzliches Sprachmodell aufgerufen.
Die Bewertung wird beim Lesen berechnet und ist deshalb immer aktuell.
"""

from collections import Counter
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.time import now_local
from app.models import Conversation
from app.models.enums import ConversationCategory, ConversationChannel, ConversationStatus
from app.schemas.quality import (
    CheckStats,
    ConversationQuality,
    FlaggedConversation,
    KnowledgeGap,
    QualityCheck,
    QualityOverview,
)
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


def evaluate(conv: Conversation) -> ConversationQuality:
    """Bewertet ein Gespräch anhand der Werkzeug-Aufrufe und der entstandenen Vorgänge."""
    if conv.channel == ConversationChannel.MANUELL:
        return ConversationQuality(rating="nicht_bewertet", reason="Manuell erfasst – kein KI-Gespräch.", checks=[])
    if conv.status == ConversationStatus.LAUFEND:
        return ConversationQuality(rating="nicht_bewertet", reason="Das Gespräch läuft noch.", checks=[])

    calls = list(conv.tool_calls)
    logged = bool(calls)
    searches = [c for c in calls if c.tool == "search_knowledge"]
    missed = [c.detail or "(ohne Text)" for c in searches if not c.ok]
    appt_calls = [c for c in calls if c.tool == "create_appointment_request"]
    failed_appt = [ERROR_TEXT.get(c.detail or "", c.detail or "unbekannter Fehler") for c in appt_calls if not c.ok]
    appts = list(conv.appointment_requests)
    callbacks = list(conv.callback_requests)
    aborted = conv.summary == STALE_SUMMARY
    checks: list[QualityCheck] = []

    # 1. Anliegen erkannt
    if conv.concern and not aborted:
        checks.append(_check("anliegen", "ok", f"{CATEGORY_TEXT[conv.category]}: {conv.concern}"))
    else:
        checks.append(_check("anliegen", "problem", "Kein Gesprächsabschluss – das Anliegen wurde nicht dokumentiert."))

    # 2. Passende Antwort
    if not logged:
        checks.append(_check("antwort", "unbekannt", NO_LOG))
    elif searches and not missed:
        checks.append(_check("antwort", "ok", f"Antwort aus der Wissensbasis belegt ({len(searches)} Suche(n))."))
    elif searches and len(missed) < len(searches):
        checks.append(
            _check(
                "antwort", "hinweis", f"{len(searches) - len(missed)} von {len(searches)} Fragen belegt beantwortet."
            )
        )
    elif searches:
        if callbacks:
            checks.append(
                _check("antwort", "hinweis", "Keine Information vorhanden – ehrlich gesagt, Rückruf aufgenommen.")
            )
        else:
            checks.append(_check("antwort", "problem", "Keine Frage konnte aus der Wissensbasis beantwortet werden."))
    elif conv.category == ConversationCategory.ALLGEMEINE_FRAGE:
        checks.append(_check("antwort", "problem", "Sachfrage ohne Nachschlagen in der Wissensbasis beantwortet."))
    else:
        checks.append(_check("antwort", "nicht_zutreffend", "Keine Sachfrage im Gespräch."))

    # 3. Termin korrekt aufgenommen
    if not (conv.category == ConversationCategory.TERMINWUNSCH or appt_calls or appts):
        checks.append(_check("termin", "nicht_zutreffend", "Kein Terminwunsch."))
    elif appts:
        a = appts[0]
        text = f"Terminanfrage {a.reference_code or f'#{a.id}'} ({a.service_type}) "
        text += "mit Zeitfenster aufgenommen" if a.requested_start else "ohne konkretes Zeitfenster aufgenommen"
        if failed_appt:
            text += f", erst nach {len(failed_appt)} Fehlversuch(en): {', '.join(failed_appt)}"
            checks.append(_check("termin", "hinweis", text + "."))
        else:
            checks.append(_check("termin", "ok", text + "."))
    else:
        text = "Terminwunsch erkannt, aber keine Terminanfrage gespeichert"
        if failed_appt:
            text += f" ({len(failed_appt)} Fehlversuch(e): {', '.join(failed_appt)})"
        checks.append(_check("termin", "problem", text + "."))

    # 4. Musste ein Mitarbeiter übernehmen?
    booked_direct = any(c.ok and c.detail == "direkt_gebucht" for c in appt_calls)
    reasons = []
    if callbacks:
        reasons.append("Rückrufwunsch aufgenommen")
    if appts and not booked_direct:
        reasons.append("Terminanfrage muss bestätigt werden")
    if aborted:
        reasons.append("Gespräch abgebrochen")
    elif not reasons and conv.status == ConversationStatus.OFFEN:
        reasons.append(
            f"nächste Schritte: {conv.next_steps}" if conv.next_steps else "Anliegen nicht abschließend geklärt"
        )
    if reasons:
        checks.append(_check("uebernahme", "hinweis", "Mitarbeiter muss übernehmen – " + "; ".join(reasons) + "."))
    else:
        checks.append(_check("uebernahme", "ok", "Von der KI vollständig erledigt."))

    # 5. Wissensbasis ausreichend
    if not logged:
        checks.append(_check("wissen", "unbekannt", NO_LOG))
    elif not searches:
        checks.append(_check("wissen", "nicht_zutreffend", "Keine Wissensfrage gestellt."))
    elif not missed:
        checks.append(_check("wissen", "ok", "Alle Fragen waren in der Wissensbasis enthalten."))
    else:
        checks.append(_check("wissen", "problem", f"Keine Information zu: {_quote(missed)}."))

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
