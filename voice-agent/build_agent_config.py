"""Erzeugt die ElevenLabs-Agent-Konfiguration (Agents-as-Code) aus den Quelldateien des Projekts.

Einzige Quelle der Wahrheit:
* Systemprompt:       voice-agent/prompts/rufbot_system_prompt.md
* Tool-Definitionen:  backend/app/voice/tools.py  (TOOL_DEFINITIONS)

Ausgabe (für die ElevenLabs-CLI ``elevenlabs agents push`` / ``elevenlabs tools add``):
* voice-agent/agent_configs/nordwerk_rufbot.json
* voice-agent/tool_configs/<tool>.json   (Client-Tools, Antwort wird abgewartet)

Aufruf aus dem Projektordner:
    backend\\.venv\\Scripts\\python.exe voice-agent\\build_agent_config.py
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.voice.tools import TOOL_DEFINITIONS  # noqa: E402

VOICE_DIR = ROOT / "voice-agent"
AGENT_NAME = "nordwerk_rufbot"

FIRST_MESSAGE = (
    "Guten Tag, hier ist der KI-Assistent von NordWerk Kfz-Service. "
    "Ich bin eine künstliche Intelligenz und helfe Ihnen gern weiter. Was kann ich für Sie tun?"
)


def build_tool_configs() -> dict[str, dict]:
    """Client-Tools: werden im Browser ausgeführt und an das Backend weitergeleitet."""
    return {
        tool["name"]: {
            "type": "client",
            "name": tool["name"],
            "description": tool["description"],
            "expects_response": True,
            "parameters": tool["parameters"],
        }
        for tool in TOOL_DEFINITIONS
    }


END_CALL_TOOL = {
    # System-Tool von ElevenLabs: der Agent beendet das Gespräch selbst
    # (https://elevenlabs.io/docs/eleven-agents/customization/tools/system-tools/end-call)
    "type": "system",
    "name": "end_call",
    "description": (
        "Beendet das Gespräch (legt auf). Nur aufrufen, nachdem save_conversation_summary ausgeführt wurde "
        "und du dich verabschiedet hast."
    ),
    "params": {"system_tool_type": "end_call"},
}


# Fachbegriffe, die die Spracherkennung bevorzugt erkennen soll (US-42, ``conversation_config.asr.keywords``,
# https://elevenlabs.io/docs/api-reference/agents/create). Gegen Hörfehler wie „Zahnrimen“; die Wissenssuche
# fängt verbleibende Fehler zusätzlich ab (knowledge_service, Ähnlichkeitsregel).
ASR_KEYWORDS = [
    "NordWerk",
    "Flensburg",
    "Inspektion",
    "Hauptuntersuchung",
    "Abgasuntersuchung",
    "TÜV",
    "Ölwechsel",
    "Motoröl",
    "Zahnriemen",
    "Steuerkette",
    "Wartungsintervall",
    "Bremsbeläge",
    "Bremsscheiben",
    "Kupplung",
    "Stoßdämpfer",
    "Achsvermessung",
    "Reifenwechsel",
    "Reifeneinlagerung",
    "Winterreifen",
    "Sommerreifen",
    "Ganzjahresreifen",
    "Klimaservice",
    "Batterie",
    "Lichtmaschine",
    "Anlasser",
    "Auspuff",
    "Windschutzscheibe",
    "Steinschlag",
    "Kühlmittel",
    "Warnleuchte",
    "Motorkontrollleuchte",
    "Ersatzwagen",
    "Kostenvoranschlag",
    "Hol- und Bringservice",
    "Vorgangsnummer",
    "Unfallschaden",
    "Gutachter",
]


def build_agent_config(prompt: str) -> dict:
    """Agent-Konfiguration für ElevenLabs (Sprache, Prompt, Werkzeuge, Gesprächsdauer, ASR-Fachbegriffe)."""
    return {
        "name": AGENT_NAME,
        "conversation_config": {
            "agent": {
                "language": "de",
                "first_message": FIRST_MESSAGE,
                "prompt": {
                    "prompt": prompt,
                    "temperature": 0.3,
                    # Wird nach "elevenlabs tools add ..." mit den zurückgegebenen IDs befüllt
                    "tool_ids": [],
                    "built_in_tools": {"end_call": END_CALL_TOOL},
                },
            },
            "conversation": {"max_duration_seconds": 600},
            "asr": {"keywords": ASR_KEYWORDS},
        },
        "tags": ["hochschulprojekt", "nordwerk-demo"],
    }


def main() -> None:
    """Schreibt tool_configs/*.json und agent_configs/<agent>.json aus Prompt und TOOL_DEFINITIONS."""
    prompt = (VOICE_DIR / "prompts" / "rufbot_system_prompt.md").read_text(encoding="utf-8")

    tool_dir = VOICE_DIR / "tool_configs"
    tool_dir.mkdir(exist_ok=True)
    for name, cfg in build_tool_configs().items():
        (tool_dir / f"{name}.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    agent_dir = VOICE_DIR / "agent_configs"
    agent_dir.mkdir(exist_ok=True)
    (agent_dir / f"{AGENT_NAME}.json").write_text(
        json.dumps(build_agent_config(prompt), ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{len(TOOL_DEFINITIONS)} Tool-Konfigurationen und 1 Agent-Konfiguration geschrieben.")


if __name__ == "__main__":
    main()
