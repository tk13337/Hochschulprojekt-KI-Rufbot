"""UT-AGENT: Die Konfiguration für ElevenLabs im Repo passt zu den Werkzeugen im Backend (US-42, US-43)."""

import json
import sys
from pathlib import Path

VOICE_DIR = Path(__file__).resolve().parents[3] / "voice-agent"


def _load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def test_tool_configs_match_tool_definitions() -> None:
    """UT-AGENT-01: Jede Werkzeug-Datei entspricht TOOL_DEFINITIONS (sonst fehlt `build_agent_config.py`)."""
    from app.voice.tools import TOOL_DEFINITIONS

    for tool in TOOL_DEFINITIONS:
        cfg = _load(VOICE_DIR / "tool_configs" / f"{tool['name']}.json")
        assert cfg["parameters"] == tool["parameters"], tool["name"]
        assert cfg["description"] == tool["description"], tool["name"]
    for name in ("create_appointment_request", "create_callback_request", "save_conversation_summary"):
        urgency = _load(VOICE_DIR / "tool_configs" / f"{name}.json")["parameters"]["properties"]["urgency"]
        assert urgency["enum"] == ["dringend", "unfall_versicherung"]  # nur die beiden Bot-Markierungen


def test_asr_keywords_in_agent_config() -> None:
    """UT-AGENT-02: Fachbegriffe für die Spracherkennung stehen ohne Doppelte in der Agent-Konfiguration."""
    sys.path.insert(0, str(VOICE_DIR))
    try:
        from build_agent_config import ASR_KEYWORDS
    finally:
        sys.path.remove(str(VOICE_DIR))
    agent = _load(VOICE_DIR / "agent_configs" / "nordwerk_rufbot.json")
    assert agent["conversation_config"]["asr"]["keywords"] == ASR_KEYWORDS
    assert len(ASR_KEYWORDS) == len(set(ASR_KEYWORDS))
    assert {"Zahnriemen", "Hauptuntersuchung", "NordWerk"} <= set(ASR_KEYWORDS)
