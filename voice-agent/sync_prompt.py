"""Überträgt Systemprompt, System-Tool `end_call`, Client-Tools und ASR-Fachbegriffe aus dem Repo nach ElevenLabs.

Liest ELEVENLABS_API_KEY und ELEVENLABS_AGENT_ID aus der .env (über die Backend-Konfiguration).
Die Tool-IDs stehen in voice-agent/agents.json; LLM und übrige Einstellungen bleiben unverändert.

Aufruf aus dem Projektordner:
    backend\\.venv\\Scripts\\python.exe voice-agent\\sync_prompt.py            # übertragen
    backend\\.venv\\Scripts\\python.exe voice-agent\\sync_prompt.py --check    # nur vergleichen
"""

import argparse
import json
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "voice-agent"))

from build_agent_config import ASR_KEYWORDS, END_CALL_TOOL  # noqa: E402

from app.core.config import get_settings  # noqa: E402

API = "https://api.elevenlabs.io/v1/convai/agents"
PROMPT_FILE = ROOT / "voice-agent" / "prompts" / "rufbot_system_prompt.md"
TOOLS_API = "https://api.elevenlabs.io/v1/convai/tools"
TOOL_CONFIG_DIR = ROOT / "voice-agent" / "tool_configs"
REGISTRY = ROOT / "voice-agent" / "agents.json"


def _contains(local: object, remote: object) -> bool:
    """True, wenn alles aus ``local`` in ``remote`` enthalten ist.

    ElevenLabs ergänzt gespeicherte Parameter um Standardfelder (z. B. ``"enum": null``),
    deshalb wird nur verglichen, was wir selbst festlegen.
    """
    if isinstance(local, dict):
        return isinstance(remote, dict) and all(k in remote and _contains(v, remote[k]) for k, v in local.items())
    if isinstance(local, list):
        return isinstance(remote, list) and len(local) == len(remote) and all(map(_contains, local, remote))
    return local == remote


def _tool_differences(client: httpx.Client) -> list[tuple[str, str, dict]]:
    """Client-Tools, deren Beschreibung/Parameter bei ElevenLabs von tool_configs/*.json abweichen."""
    tool_ids = json.loads(REGISTRY.read_text(encoding="utf-8"))["tools"]
    outdated = []
    for name, tool_id in tool_ids.items():
        local = json.loads((TOOL_CONFIG_DIR / f"{name}.json").read_text(encoding="utf-8"))
        remote = client.get(f"{TOOLS_API}/{tool_id}").raise_for_status().json()["tool_config"]
        same_params = _contains(local["parameters"], remote.get("parameters"))
        if remote.get("description") != local["description"] or not same_params:
            outdated.append((name, tool_id, local))
    return outdated


def _asr_keywords(client: httpx.Client, url: str) -> list[str]:
    """Bei ElevenLabs hinterlegte Fachbegriffe der Spracherkennung (US-42)."""
    asr = client.get(url).raise_for_status().json()["conversation_config"].get("asr") or {}
    return list(asr.get("keywords") or [])


def _differences(prompt_cfg: dict, local_prompt: str) -> list[str]:
    diffs = []
    if prompt_cfg.get("prompt") != local_prompt:
        diffs.append("Systemprompt")
    end_call = (prompt_cfg.get("built_in_tools") or {}).get("end_call") or {}
    if end_call.get("description") != END_CALL_TOOL["description"]:
        diffs.append("end_call")
    return diffs


def main() -> int:
    """Vergleicht den Agenten bei ElevenLabs mit dem Repo und überträgt Abweichungen (``--check``: nur prüfen)."""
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
        outdated_tools = _tool_differences(client)
        asr_outdated = _asr_keywords(client, url) != ASR_KEYWORDS
        all_diffs = diffs + [f"Tool {name}" for name, _, _ in outdated_tools]
        if asr_outdated:
            all_diffs.append("ASR-Schlüsselwörter")
        if not all_diffs:
            print("Agent ist aktuell (Systemprompt, end_call und Tools).")
            return 0
        if args.check:
            print(f"Abweichend: {', '.join(all_diffs)} – mit 'sync_prompt.py' übertragen.")
            return 1

        for name, tool_id, local in outdated_tools:
            client.patch(f"{TOOLS_API}/{tool_id}", json={"tool_config": local}).raise_for_status()
            print(f"Tool {name} aktualisiert.")
        if asr_outdated:
            client.patch(url, json={"conversation_config": {"asr": {"keywords": ASR_KEYWORDS}}}).raise_for_status()
            ok = _asr_keywords(client, url) == ASR_KEYWORDS
            print(f"ASR-Schlüsselwörter übertragen: {'OK' if ok else 'FEHLER'} ({len(ASR_KEYWORDS)} Begriffe)")
            if not ok:
                return 1
        if not diffs:
            remaining_tools = _tool_differences(client)
            print("OK" if not remaining_tools else f"FEHLER bei: {[n for n, _, _ in remaining_tools]}")
            return 0 if not remaining_tools else 1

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
