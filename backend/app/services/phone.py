"""Validierung und Normalisierung von Telefonnummern.

Ziel: unvollständige oder offensichtlich falsche Nummern erkennen, damit der
Sprachagent nachfragen kann. Ergebnis ist ein E.164-ähnliches Format
(``+49461123456``). Nationale Nummern (führende 0) werden als deutsch interpretiert.
"""

import re

_ALLOWED_CHARS = re.compile(r"^[0-9+()\-/ .]+$")

# Deutsche Rufnummern: nationale Nummer ohne führende 0 hat 6–12 Ziffern
# (Ortsnetz + Teilnehmer bzw. Mobilfunk). Internationale Nummern: 8–15 Ziffern.
_DE_MIN, _DE_MAX = 6, 12
_INTL_MIN, _INTL_MAX = 8, 15


class InvalidPhoneNumberError(ValueError):
    """Telefonnummer ist ungültig oder unvollständig."""


def normalize_phone(raw: str) -> str:
    """Prüft eine Telefonnummer und gibt sie normalisiert zurück.

    Eingabe: z. B. ``"0461 123456"``, ``"+49 (461) 12 34 56"``, ``"0049461123456"``
    Ausgabe: ``"+49461123456"``

    Wirft ``InvalidPhoneNumberError`` mit einer verständlichen deutschen Meldung.
    """
    value = (raw or "").strip()
    if not value:
        raise InvalidPhoneNumberError("Es wurde keine Telefonnummer angegeben.")
    if not _ALLOWED_CHARS.match(value):
        raise InvalidPhoneNumberError("Die Telefonnummer enthält ungültige Zeichen.")
    if value.count("+") > 1 or ("+" in value and not value.startswith("+")):
        raise InvalidPhoneNumberError("Das Pluszeichen darf nur am Anfang stehen.")

    digits = re.sub(r"\D", "", value)
    if value.startswith("+"):
        international = digits
    elif digits.startswith("00"):
        international = digits[2:]
    elif digits.startswith("0"):
        international = "49" + digits[1:]
    else:
        raise InvalidPhoneNumberError("Die Telefonnummer muss mit Vorwahl angegeben werden (beginnend mit 0 oder +).")

    if international.startswith("49"):
        national_len = len(international) - 2
        if national_len < _DE_MIN:
            raise InvalidPhoneNumberError("Die Telefonnummer ist zu kurz – vermutlich unvollständig.")
        if national_len > _DE_MAX:
            raise InvalidPhoneNumberError("Die Telefonnummer ist zu lang.")
    elif not _INTL_MIN <= len(international) <= _INTL_MAX:
        raise InvalidPhoneNumberError("Die Telefonnummer hat keine gültige Länge.")

    return "+" + international
