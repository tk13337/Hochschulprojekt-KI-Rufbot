from datetime import datetime

from app.schemas.common import ORMModel


class ActivityRead(ORMModel):
    id: int
    message: str
    actor: str
    created_at: datetime
