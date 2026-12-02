"""Überträgt den Systemprompt aus dem Repo auf den ElevenLabs-Agenten.

Liest ELEVENLABS_API_KEY und ELEVENLABS_AGENT_ID aus der .env (über die Backend-Konfiguration).
Tools, LLM und übrige Einstellungen des Agenten bleiben unverändert.

Aufruf aus dem Projektordner:
    backend\\.venv\\Scripts\\python.exe voice-agent\\sync_prompt.py            # übertragen
    backend\\.venv\\Scripts\\python.exe voice-agent\\sync_prompt.py --check    # nur vergleichen
"""

import argparse
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.config import get_settings  # noqa: E402

API = "https://api.elevenlabs.io/v1/convai/agents"
PROMPT_FILE = ROOT / "voice-agent" / "prompts" / "rufbot_system_prompt.md"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="nur prüfen, nichts ändern")
    args = parser.parse_args()

    settings = get_settings()
    if not (settings.elevenlabs_api_key and settings.elevenlabs_agent_id):
        print("ELEVENLABS_API_KEY oder ELEVENLABS_AGENT_ID fehlt in der .env.")
        return 2

    url = f"{API}/{settings.elevenlabs_agent_id}"
    headers = {"xi-api-key": settings.elevenlabs_api_key}
    local_prompt = PROMPT_FILE.read_text(encoding="utf-8")

    with httpx.Client(timeout=30, headers=headers) as client:
        agent = client.get(url).raise_for_status().json()
        prompt_cfg = agent["conversation_config"]["agent"]["prompt"]
        if prompt_cfg.get("prompt") == local_prompt:
            print("Prompt ist bereits aktuell.")
            return 0
        if args.check:
            print("Prompt weicht ab – mit 'sync_prompt.py' übertragen.")
            return 1

        prompt_cfg.pop("tools", None)  # API akzeptiert nur tool_ids ODER tools
        prompt_cfg["prompt"] = local_prompt
        client.patch(url, json={"conversation_config": {"agent": {"prompt": prompt_cfg}}}).raise_for_status()

        updated = client.get(url).raise_for_status().json()["conversation_config"]["agent"]["prompt"]
        ok = updated.get("prompt") == local_prompt
        print(f"Prompt übertragen: {'OK' if ok else 'FEHLER'} | Tools: {len(updated.get('tool_ids', []))}")
        return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
