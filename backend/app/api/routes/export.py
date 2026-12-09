"""CSV-Downloads für Mitarbeitende (Öffnen in Excel / LibreOffice)."""

from fastapi import APIRouter, HTTPException, Response, status

from app.api.deps import CurrentUser, DbSession
from app.core.time import now_local
from app.services import export_service

router = APIRouter(prefix="/export", tags=["Export"])

EXPORTS = {
    "terminanfragen": export_service.appointments_csv,
    "rueckrufe": export_service.callbacks_csv,
    "gespraeche": export_service.conversations_csv,
}


@router.get("/{kind}.csv", response_class=Response)
def export_csv(kind: str, db: DbSession, _: CurrentUser) -> Response:
    """Liefert ``terminanfragen``, ``rueckrufe`` oder ``gespraeche`` als CSV-Datei."""
    builder = EXPORTS.get(kind)
    if builder is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Unbekannter Export.")
    filename = f"{kind}-{now_local():%Y-%m-%d}.csv"
    return Response(
        content=builder(db).encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"', "Cache-Control": "no-store"},
    )
