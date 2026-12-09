"""ORM-Modelle. Der Import hier registriert alle Tabellen in ``Base.metadata``."""

from app.models.activity import ActivityLog
from app.models.appointment import AppointmentRequest
from app.models.calendar_event import CalendarEvent
from app.models.callback import CallbackRequest
from app.models.company import CompanySettings
from app.models.conversation import Conversation
from app.models.knowledge import KnowledgeBaseEntry
from app.models.notification import Notification
from app.models.user import User

__all__ = [
    "ActivityLog",
    "AppointmentRequest",
    "CalendarEvent",
    "CallbackRequest",
    "CompanySettings",
    "Conversation",
    "KnowledgeBaseEntry",
    "Notification",
    "User",
]
