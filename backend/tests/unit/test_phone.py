"""UT-PHONE: Telefonnummernvalidierung (Unit-Ebene)."""

import pytest

from app.services.phone import InvalidPhoneNumberError, normalize_phone


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("0461 123456", "+49461123456"),  # UT-PHONE-01 Festnetz national
        ("+49 (461) 12 34 56", "+49461123456"),  # UT-PHONE-02 international mit Klammern
        ("0049461123456", "+49461123456"),  # UT-PHONE-03 00-Präfix
        ("0170/1234567", "+491701234567"),  # UT-PHONE-04 Mobil mit Schrägstrich
        ("+43 1 2345678", "+4312345678"),  # UT-PHONE-05 Österreich
    ],
)
def test_valid_numbers_are_normalized(raw: str, expected: str) -> None:
    assert normalize_phone(raw) == expected


@pytest.mark.parametrize(
    ("raw", "message_part"),
    [
        ("", "keine Telefonnummer"),  # UT-PHONE-06 leer
        ("0461 12", "zu kurz"),  # UT-PHONE-07 unvollständig
        ("0461-abc123", "ungültige Zeichen"),  # UT-PHONE-08 Buchstaben
        ("461123456", "Vorwahl"),  # UT-PHONE-09 ohne Vorwahl
        ("0461 1234567890123", "zu lang"),  # UT-PHONE-10 zu lang
        ("04+61123456", "Pluszeichen"),  # UT-PHONE-11 Plus in der Mitte
    ],
)
def test_invalid_numbers_are_rejected(raw: str, message_part: str) -> None:
    with pytest.raises(InvalidPhoneNumberError, match=message_part):
        normalize_phone(raw)
