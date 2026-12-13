"""Fachliche Fehler, die von Services ausgelöst und in der API in HTTP-Antworten übersetzt werden."""


class DomainError(Exception):
    """Basisklasse für fachliche Fehler."""

    status_code = 400

    def __init__(self, message: str):
        """Speichert die deutsche Meldung, die der Fehler-Handler als ``detail`` an das Frontend gibt."""
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    """Gesuchter Datensatz existiert nicht (HTTP 404)."""

    status_code = 404


class ConflictError(DomainError):
    """z. B. Doppelbuchung eines Zeitfensters."""

    status_code = 409


class ForbiddenError(DomainError):
    """Aktion ist nur Administratoren erlaubt, z. B. erledigten Rückruf wieder öffnen (HTTP 403)."""

    status_code = 403


class InvalidStatusTransitionError(DomainError):
    """Statuswechsel ist fachlich nicht erlaubt, z. B. „erledigt“ → „offen“ (HTTP 409)."""

    status_code = 409
