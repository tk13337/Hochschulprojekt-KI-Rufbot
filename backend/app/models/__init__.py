"""ORM-Modelle. Der Import hier registriert alle Tabellen in ``Base.metadata``."""

from app.models.activity import ActivityLog
from app.models.appointment import AppointmentRequest
from app.models.calendar_event import CalendarEvent
from app.models.callback import CallbackRequest
from app.models.company import CompanySettings
from app.models.conversation import Conversation
from app.models.customer import Customer
from app.models.knowledge import KnowledgeBaseEntry
from app.models.notification import Notification
from app.models.tool_call import ConversationToolCall
from app.models.user import User

__all__ = [
    "ActivityLog",
    "AppointmentRequest",
    "CalendarEvent",
    "CallbackRequest",
    "CompanySettings",
    "Conversation",
    "ConversationToolCall",
    "Customer",
    "KnowledgeBaseEntry",
    "Notification",
    "User",
]

# Kundentabelle automatisch pflegen (Session-Ereignisse, ADR-15) – erst nach allen Modellen importieren
from app.models import customer_sync  # noqa: E402, F401
