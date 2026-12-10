"""Adapter für Sprach-KI-Anbieter.

Die restliche Anwendung kennt nur die Schnittstelle ``VoiceProvider``. Ein
Anbieterwechsel erfolgt über ``VOICE_PROVIDER`` in der ``.env``. Die Agent-Tools
(``app/voice/tools.py``) sind für alle Anbieter identisch.

Implementiert:   ElevenLabs Agents (WebRTC, Conversation Token)
Vorbereitet:     OpenAI Realtime (Schnittstelle vorhanden, nicht implementiert)
"""

from typing import Any, Protocol

import httpx

from app.core.config import Settings
from app.core.errors import DomainError

ELEVENLABS_TOKEN_URL = "https://api.elevenlabs.io/v1/convai/conversation/token"


class VoiceProviderError(DomainError):
    """Sprach-KI nicht konfiguriert oder nicht erreichbar."""

    status_code = 503


class VoiceProvider(Protocol):
    """Schnittstelle zur Sprach-KI; so lässt sich der Anbieter austauschen."""

    name: str

    def is_configured(self) -> bool:
        """True, wenn alle Zugangsdaten für den Anbieter vorhanden sind."""
        ...

    def create_client_credentials(self) -> dict[str, Any]:
        """Kurzlebige Zugangsdaten, mit denen der Browser das Gespräch startet (nie der API-Key selbst)."""
        ...


class ElevenLabsProvider:
    """ElevenLabs Agents: holt pro Gespräch ein Conversation Token (WebRTC)."""

    name = "elevenlabs"

    def __init__(self, api_key: str, agent_id: str, client: httpx.Client | None = None):
        """API-Schlüssel (bleibt auf dem Server) und Agent-ID; ``client`` ist in Tests austauschbar."""
        self._api_key = api_key
        self._agent_id = agent_id
        self._client = client

    def is_configured(self) -> bool:
        """True, wenn API-Schlüssel und Agent-ID gesetzt sind."""
        return bool(self._api_key and self._agent_id)

    def create_client_credentials(self) -> dict[str, Any]:
        """Holt bei ElevenLabs ein kurzlebiges Gesprächs-Token; Fehler als ``VoiceProviderError``."""
        if not self.is_configured():
            raise VoiceProviderError(
                "Die Sprach-KI ist nicht eingerichtet: ELEVENLABS_API_KEY und ELEVENLABS_AGENT_ID fehlen."
            )
        client = self._client or httpx.Client(timeout=10)
        try:
            response = client.get(
                ELEVENLABS_TOKEN_URL, params={"agent_id": self._agent_id}, headers={"xi-api-key": self._api_key}
            )
        except httpx.HTTPError as exc:
            raise VoiceProviderError("ElevenLabs ist nicht erreichbar. Bitte später erneut versuchen.") from exc
        finally:
            if self._client is None:
                client.close()

        if response.status_code != 200:
            raise VoiceProviderError(
                f"ElevenLabs hat die Anfrage abgelehnt (HTTP {response.status_code}). API-Key und Agent-ID prüfen."
            )
        token = response.json().get("token")
        if not token:
            raise VoiceProviderError("ElevenLabs hat kein Gesprächs-Token geliefert.")
        return {"conversation_token": token}


class OpenAIRealtimeProvider:
    """Platzhalter: Schnittstelle für einen späteren Wechsel auf OpenAI Realtime (nicht implementiert)."""

    name = "openai"

    def is_configured(self) -> bool:
        """Immer False: dieser Anbieter kann keine Gespräche starten."""
        return False

    def create_client_credentials(self) -> dict[str, Any]:
        """Wirft immer ``VoiceProviderError`` mit verständlicher Meldung."""
        raise VoiceProviderError("Der Anbieter OpenAI Realtime ist vorbereitet, aber noch nicht implementiert.")


class DisabledProvider:
    """Platzhalter ohne Sprach-KI (Demo-Modus): Gespräche können nicht gestartet werden."""

    name = "demo"

    def is_configured(self) -> bool:
        """Immer False: dieser Anbieter kann keine Gespräche starten."""
        return False

    def create_client_credentials(self) -> dict[str, Any]:
        """Wirft immer ``VoiceProviderError`` mit verständlicher Meldung."""
        raise VoiceProviderError("Die Sprach-KI ist deaktiviert (VOICE_PROVIDER=demo).")


def get_voice_provider(settings: Settings) -> VoiceProvider:
    """Wählt den Anbieter aus der Konfiguration (``VOICE_PROVIDER``)."""
    if settings.voice_provider == "elevenlabs":
        return ElevenLabsProvider(settings.elevenlabs_api_key, settings.elevenlabs_agent_id)
    if settings.voice_provider == "openai":
        return OpenAIRealtimeProvider()
    return DisabledProvider()
