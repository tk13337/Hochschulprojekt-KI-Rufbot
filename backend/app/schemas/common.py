"""Gemeinsame Bausteine für Pydantic-Schemas."""

from typing import Annotated

from email_validator import EmailNotValidError, validate_email
from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints

from app.services.phone import normalize_phone


def _normalize_email(value: str) -> str:
    """Prüft das E-Mail-Format ohne DNS-Abfrage. Erlaubt reservierte Testdomains (``*.test``)."""
    try:
        return validate_email(value, check_deliverability=False, test_environment=True).normalized.lower()
    except EmailNotValidError as exc:
        raise ValueError(f"Ungültige E-Mail-Adresse: {exc}") from None


Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=255), AfterValidator(_normalize_email)]
"""E-Mail-Adresse (normalisiert, kleingeschrieben)."""


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


OptionalEmail = Annotated[
    str | None,
    BeforeValidator(_blank_to_none),
    AfterValidator(lambda v: _normalize_email(v) if v else None),
]
"""Optionale E-Mail-Adresse; leerer Text wird zu ``None``."""


class ORMModel(BaseModel):
    """Basis für Antwortschemas, die direkt aus ORM-Objekten gebaut werden."""

    model_config = ConfigDict(from_attributes=True)


PhoneNumber = Annotated[str, StringConstraints(strip_whitespace=True, max_length=40), AfterValidator(normalize_phone)]
"""Telefonnummer – wird validiert und normalisiert (``+49…``)."""

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]


class BulkDelete(BaseModel):
    """IDs der Vorgänge, die gemeinsam gelöscht werden sollen (Aufräumen erledigter Vorgänge)."""

    ids: list[int] = Field(min_length=1, max_length=500)


class BulkDeleteResult(BaseModel):
    """Anzahl der gelöschten Vorgänge."""

    deleted: int
