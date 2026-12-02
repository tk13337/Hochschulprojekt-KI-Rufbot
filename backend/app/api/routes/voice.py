"""Endpunkte für den Sprachagenten (öffentlich erreichbar, durch Gesprächs-Token geschützt)."""

from typing import Any

from fastapi import APIRouter

from app.api.deps import DbSession, VoiceConversationId
from app.voice.tools import TOOL_DEFINITIONS, execute_tool

router = APIRouter(prefix="/voice", tags=["Sprachagent"])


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
