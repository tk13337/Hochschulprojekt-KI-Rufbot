"""Einstiegspunkt der FastAPI-Anwendung.

Start (Entwicklung):  ``uvicorn app.main:app --reload`` im Ordner ``backend``.
API-Dokumentation:    http://localhost:8000/docs
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import (
    activity,
    appointments,
    auth,
    calendar,
    callbacks,
    conversations,
    cron,
    customers,
    dashboard,
    export,
    knowledge,
    public,
    quality,
    search,
    settings,
    voice,
)
from app.core.config import get_settings
from app.core.errors import DomainError


def create_app() -> FastAPI:
    """Erzeugt die FastAPI-Anwendung: CORS, Fehlerbehandlung und alle Router unter ``/api``."""
    cfg = get_settings()
    app = FastAPI(
        title="KI-Rufbot API",
        version="1.0.0",
        description="Backend des KI-Telefonassistenten von NordWerk Kfz-Service.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Content-Disposition"],  # Dateiname beim CSV-Export
    )

    @app.middleware("http")
    async def _security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        return response

    @app.exception_handler(DomainError)
    async def _domain_error(_: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    @app.get("/api/health", tags=["System"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    routers = (
        activity,
        auth,
        knowledge,
        appointments,
        callbacks,
        conversations,
        calendar,
        cron,
        dashboard,
        export,
        customers,
        quality,
        search,
        settings,
        public,
        voice,
    )
    for module in routers:
        app.include_router(module.router, prefix="/api")

    return app


app = create_app()
