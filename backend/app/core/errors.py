"""Fachliche Fehler, die von Services ausgelöst und in der API in HTTP-Antworten übersetzt werden."""


class DomainError(Exception):
    """Basisklasse für fachliche Fehler."""

    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    """z. B. Doppelbuchung eines Zeitfensters."""

    status_code = 409


class InvalidStatusTransitionError(DomainError):
    status_code = 409
