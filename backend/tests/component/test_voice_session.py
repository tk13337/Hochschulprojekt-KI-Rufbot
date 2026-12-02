"""CT-VOICE: Gesprächsstart, Anbieter-Adapter und Missbrauchsschutz (Komponenten-Ebene).

Die echte ElevenLabs-API wird hier NICHT aufgerufen (keine Kosten, keine
Zugangsdaten nötig). Stattdessen simuliert ``httpx.MockTransport`` die Antwort.
"""

import httpx
import pytest

from app.api.routes import voice as voice_routes
from app.core.config import Settings
from app.core.errors import DomainError
from app.core.rate_limit import RateLimiter
from app.voice.providers import ELEVENLABS_TOKEN_URL, ElevenLabsProvider, get_voice_provider


@pytest.fixture(autouse=True)
def _reset_limiter():
    voice_routes.session_limiter.reset()


def _mock_client(status_code: int, body: dict, seen: list | None = None) -> httpx.Client:
    def handler(request: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(request)
        return httpx.Response(status_code, json=body)

    return httpx.Client(transport=httpx.MockTransport(handler))


def test_elevenlabs_provider_requests_token_with_key_header() -> None:
    """CT-VOICE-01: korrekter Endpunkt, Agent-ID als Query, API-Key nur im Header."""
    seen: list[httpx.Request] = []
    provider = ElevenLabsProvider("secret-key", "agent_123", client=_mock_client(200, {"token": "tok"}, seen))
    assert provider.create_client_credentials() == {"conversation_token": "tok"}
    req = seen[0]
    assert str(req.url).startswith(ELEVENLABS_TOKEN_URL)
    assert req.url.params["agent_id"] == "agent_123"
    assert req.headers["xi-api-key"] == "secret-key"


def test_elevenlabs_provider_error_is_readable() -> None:
    """CT-VOICE-02: abgelehnter Schlüssel -> verständliche 503-Meldung."""
    provider = ElevenLabsProvider("bad", "agent_123", client=_mock_client(401, {"detail": "invalid"}))
    with pytest.raises(DomainError) as exc:
        provider.create_client_credentials()
    assert exc.value.status_code == 503 and "HTTP 401" in exc.value.message


def test_unconfigured_provider_returns_503(client, monkeypatch) -> None:
    """CT-VOICE-03: ohne Zugangsdaten startet kein Gespräch und es entsteht kein Datensatz."""
    monkeypatch.setattr(
        voice_routes, "get_settings", lambda: Settings(voice_provider="elevenlabs", elevenlabs_api_key="")
    )
    res = client.post("/api/voice/session")
    assert res.status_code == 503
    assert "ELEVENLABS_API_KEY" in res.json()["detail"]
    assert client.get("/api/voice/status").json()["configured"] is False


def test_session_start_returns_tokens_but_never_api_key(client, monkeypatch, staff_headers) -> None:
    """CT-VOICE-04: Antwort enthält Gesprächs-Token, NIE den API-Key; Gespräch ist angelegt."""
    settings = Settings(voice_provider="elevenlabs", elevenlabs_api_key="secret-key", elevenlabs_agent_id="agent_1")
    monkeypatch.setattr(voice_routes, "get_settings", lambda: settings)
    monkeypatch.setattr(
        voice_routes,
        "get_voice_provider",
        lambda s: ElevenLabsProvider(s.elevenlabs_api_key, s.elevenlabs_agent_id, _mock_client(200, {"token": "t"})),
    )
    res = client.post("/api/voice/session")
    assert res.status_code == 201
    body = res.json()
    assert "secret-key" not in res.text
    assert body["credentials"] == {"conversation_token": "t"} and body["context"].startswith("Heute ist")

    headers = {"Authorization": f"Bearer {body['voice_token']}"}
    assert client.post("/api/voice/session/end", headers=headers).json() == {"status": "beendet"}
    conv = client.get(f"/api/conversations/{body['conversation_id']}", headers=staff_headers).json()
    assert conv["channel"] == "web" and conv["status"] == "offen" and conv["ended_at"] is not None


def test_transcript_only_stored_when_enabled(client, voice_session, db, staff_headers) -> None:
    """CT-VOICE-06: Datensparsamkeit – Verlauf wird standardmäßig verworfen, nur mit Einstellung gespeichert."""
    from app.services.company_service import get_company

    conv_id, headers = voice_session
    client.post("/api/voice/session/end", json={"transcript": "Kunde: Hallo"}, headers=headers)
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["transcript"] is None

    get_company(db).store_transcripts = True
    db.commit()
    client.post("/api/voice/session/end", json={"transcript": "Kunde: Hallo"}, headers=headers)
    assert client.get(f"/api/conversations/{conv_id}", headers=staff_headers).json()["transcript"] == "Kunde: Hallo"


def test_session_rate_limit(client, monkeypatch) -> None:
    """CT-VOICE-05: mehr als 10 Gesprächsstarts pro Stunde und IP -> 429."""
    monkeypatch.setattr(voice_routes, "session_limiter", RateLimiter(max_calls=2, window_seconds=3600))
    for _ in range(2):
        client.post("/api/voice/session")
    assert client.post("/api/voice/session").status_code == 429


def test_rate_limiter_window_expires() -> None:
    """UT-RL-01"""
    limiter = RateLimiter(max_calls=1, window_seconds=10)
    assert limiter.allow("ip", now=0)
    assert not limiter.allow("ip", now=5)
    assert limiter.allow("ip", now=10)


def test_provider_selection() -> None:
    """UT-VOICE-01: Anbieterwahl über VOICE_PROVIDER."""
    assert get_voice_provider(Settings(voice_provider="elevenlabs")).name == "elevenlabs"
    assert get_voice_provider(Settings(voice_provider="openai")).name == "openai"
    assert get_voice_provider(Settings(voice_provider="demo")).is_configured() is False
