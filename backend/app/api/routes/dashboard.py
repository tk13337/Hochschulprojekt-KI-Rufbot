from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.dashboard import DashboardStats
from app.services import dashboard_service, retention_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def stats(db: DbSession, _: CurrentUser):
    retention_service.purge_expired(db)  # Löschfrist durchsetzen (siehe retention_service)
    return dashboard_service.get_stats(db)
