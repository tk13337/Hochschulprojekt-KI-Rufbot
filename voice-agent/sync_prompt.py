"""Überträgt Systemprompt und System-Tool `end_call` aus dem Repo auf den ElevenLabs-Agenten.

Liest ELEVENLABS_API_KEY und ELEVENLABS_AGENT_ID aus der .env (über die Backend-Konfiguration).
Eigene Tools (tool_ids), LLM und übrige Einstellungen des Agenten bleiben unverändert.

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
sys.path.insert(0, str(ROOT / "voice-agent"))

from app.core.config import get_settings  # noqa: E402
from build_agent_config import END_CALL_TOOL  # noqa: E402

API = "https://api.elevenlabs.io/v1/convai/agents"
PROMPT_FILE = ROOT / "voice-agent" / "prompts" / "rufbot_system_prompt.md"


def _differences(prompt_cfg: dict, local_prompt: str) -> list[str]:
    diffs = []
    if prompt_cfg.get("prompt") != local_prompt:
        diffs.append("Systemprompt")
    end_call = (prompt_cfg.get("built_in_tools") or {}).get("end_call") or {}
    if end_call.get("description") != END_CALL_TOOL["description"]:
        diffs.append("end_call")
    return diffs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="nur prüfen, nichts ändern")
    args = parser.parse_args()

    settings = get_settings()
    if not (settings.elevenlabs_api_key and settings.elevenlabs_agent_id):
        print("ELEVENLABS_API_KEY oder ELEVENLABS_AGENT_ID fehlt in der .env.")
        return 2

    url = f"{API}/{settings.elevenlabs_agent_id}"
    local_prompt = PROMPT_FILE.read_text(encoding="utf-8")

    with httpx.Client(timeout=30, headers={"xi-api-key": settings.elevenlabs_api_key}) as client:
        prompt_cfg = client.get(url).raise_for_status().json()["conversation_config"]["agent"]["prompt"]
        diffs = _differences(prompt_cfg, local_prompt)
        if not diffs:
            print("Agent ist aktuell (Systemprompt und end_call).")
            return 0
        if args.check:
            print(f"Abweichend: {', '.join(diffs)} – mit 'sync_prompt.py' übertragen.")
            return 1

        prompt_cfg.pop("tools", None)  # API akzeptiert nur tool_ids ODER tools
        prompt_cfg["prompt"] = local_prompt
        built_in = prompt_cfg.get("built_in_tools") or {}
        built_in["end_call"] = END_CALL_TOOL
        prompt_cfg["built_in_tools"] = built_in
        client.patch(url, json={"conversation_config": {"agent": {"prompt": prompt_cfg}}}).raise_for_status()

        updated = client.get(url).raise_for_status().json()["conversation_config"]["agent"]["prompt"]
        remaining = _differences(updated, local_prompt)
        print(
            f"Übertragen: {', '.join(diffs)} | {'OK' if not remaining else 'FEHLER: ' + ', '.join(remaining)} "
            f"| eigene Tools: {len(updated.get('tool_ids', []))}"
        )
        return 0 if not remaining else 1


if __name__ == "__main__":
    raise SystemExit(main())
