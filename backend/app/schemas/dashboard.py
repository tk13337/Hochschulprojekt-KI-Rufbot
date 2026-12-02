from datetime import datetime

from pydantic import BaseModel


class ActivityItem(BaseModel):
    kind: str  # conversation | appointment | callback
    id: int
    title: str
    status: str
    timestamp: datetime


class DashboardStats(BaseModel):
    conversations_total: int
    conversations_today: int
    callbacks_open: int
    appointments_open: int
    resolved_total: int
    recent_activity: list[ActivityItem]
