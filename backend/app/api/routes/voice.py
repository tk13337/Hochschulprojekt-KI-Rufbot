"""Endpunkte für den Sprachagenten.

Ablauf Web-Sprachdemo:
1. ``POST /api/voice/session``  -> Gespräch anlegen, ElevenLabs-Token holen, Gesprächs-Token ausgeben
2. Browser startet das Gespräch bei ElevenLabs; der Agent ruft Client-Tools auf
3. Browser leitet jeden Tool-Aufruf an ``POST /api/voice/tools/{name}`` weiter (mit Gesprächs-Token)
4. ``POST /api/voice/session/end`` -> Gespräch als beendet markieren
"""

from typing import Any

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field

from app.api.deps import DbSession, VoiceConversationId
from app.core.config import get_settings
from app.core.rate_limit import RateLimiter
from app.core.security import VOICE_SCOPE, create_token
from app.core.time import now_local
from app.models.enums import ConversationChannel
from app.services import conversation_service
from app.services.calendar_service import GERMAN_WEEKDAYS
from app.services.company_service import get_company
from app.voice.providers import get_voice_provider
from app.voice.tools import TOOL_DEFINITIONS, execute_tool

router = APIRouter(prefix="/voice", tags=["Sprachagent"])

# Schutz vor Missbrauch (jedes Gespräch verursacht Kosten beim Sprach-KI-Anbieter)
session_limiter = RateLimiter(max_calls=10, window_seconds=3600)


class VoiceStatus(BaseModel):
    """Ob eine Sprach-KI eingerichtet ist und welche."""

    provider: str
    configured: bool


class VoiceSessionResponse(BaseModel):
    """Start eines Sprachgesprächs: Gesprächs-ID, Token für die Bot-Tools und Zugang für den Browser."""

    conversation_id: int
    voice_token: str
    provider: str
    credentials: dict[str, Any]
    context: str


@router.get("/status", response_model=VoiceStatus)
def voice_status() -> VoiceStatus:
    """Ist die Sprach-KI eingerichtet? (ohne Schlüssel preiszugeben)"""
    provider = get_voice_provider(get_settings())
    return VoiceStatus(provider=provider.name, configured=provider.is_configured())


def client_ip(request: Request) -> str:
    """Echte Client-IP. Hinter Vercel/Proxy steht sie im ersten Eintrag von ``X-Forwarded-For``."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/session", response_model=VoiceSessionResponse, status_code=status.HTTP_201_CREATED)
def start_session(request: Request, db: DbSession) -> VoiceSessionResponse:
    """Startet ein Sprachgespräch im Browser. Begrenzt pro IP-Adresse; ohne eingerichtete KI HTTP 503."""
    if not session_limiter.allow(client_ip(request)):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Zu viele Gespräche. Bitte später erneut versuchen.")

    settings = get_settings()
    provider = get_voice_provider(settings)
    credentials = provider.create_client_credentials()  # wirft 503, wenn nicht eingerichtet

    conversation = conversation_service.start_conversation(db, ConversationChannel.WEB)
    voice_token = create_token(str(conversation.id), VOICE_SCOPE, settings.voice_token_minutes)
    now = now_local()
    context = f"Heute ist {GERMAN_WEEKDAYS[now.weekday()]}, der {now:%d.%m.%Y}, aktuelle Uhrzeit {now:%H:%M} Uhr."
    return VoiceSessionResponse(
        conversation_id=conversation.id,
        voice_token=voice_token,
        provider=provider.name,
        credentials=credentials,
        context=context,
    )


class EndSessionRequest(BaseModel):
    """Gesprächsende, optional mit dem Gesprächsverlauf aus dem Browser."""

    transcript: str | None = Field(default=None, max_length=50_000)


@router.post("/session/end")
def end_session(
    db: DbSession, conversation_id: VoiceConversationId, data: EndSessionRequest | None = None
) -> dict[str, str]:
    """Beendet das Gespräch. Der Verlauf wird NUR gespeichert, wenn das in den Einstellungen aktiviert ist."""
    conversation = conversation_service.end_conversation(db, conversation_id)
    if data and data.transcript and get_company(db).store_transcripts:
        conversation.transcript = data.transcript
        db.commit()
    return {"status": "beendet"}


@router.get("/tools")
def tool_definitions() -> list[dict[str, Any]]:
    """Anbieterunabhängige Tool-Definitionen (Name, Beschreibung, JSON-Schema)."""
    return TOOL_DEFINITIONS


@router.post("/tools/{tool_name}")
def run_tool(
    tool_name: str, arguments: dict[str, Any], db: DbSession, conversation_id: VoiceConversationId
) -> dict[str, Any]:
    """Führt ein Agent-Tool für das Gespräch aus, das im Token steht."""
    return execute_tool(db, conversation_id, tool_name, arguments)
