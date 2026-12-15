"""UT-DUR: Termindauer je Leistung (US-44)."""

import pytest

from app.services.service_durations import MAX_MINUTES, minutes_for


@pytest.mark.parametrize(
    ("service", "minutes"),
    [
        ("Ölwechsel", 30),
        ("Reifenwechsel auf Winterreifen", 45),
        ("Inspektion", 180),
        ("HU/AU beim TÜV", 60),
        ("Klimaservice", 60),
        ("Batterie tauschen", 30),
        ("Bremsbeläge vorne erneuern", 120),
        ("Zahnriemenwechsel", 240),
        ("Achsvermessung", 60),
    ],
)
def test_known_services_have_their_duration(service: str, minutes: int) -> None:
    """UT-DUR-01: Bekannte Leistungen belegen ihre feste Dauer (Werte wie in der Wissensbasis)."""
    assert minutes_for(service, 60) == minutes


def test_several_services_add_up_and_are_capped() -> None:
    """UT-DUR-02: Mehrere Leistungen werden addiert, höchstens ein Arbeitstag."""
    assert minutes_for("Ölwechsel und Reifenwechsel", 60) == 75
    assert minutes_for("Inspektion, Zahnriemen und Bremsen", 60) == MAX_MINUTES


@pytest.mark.parametrize("service", [None, "", "Karosserie", "Lackschaden hinten", "Sonstiges"])
def test_unknown_services_use_default(service: str | None) -> None:
    """UT-DUR-03: Ohne erkannte Leistung gilt die Standarddauer aus den Einstellungen."""
    assert minutes_for(service, 90) == 90
