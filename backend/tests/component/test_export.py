"""CSV-Export (EXP-01 bis EXP-04)."""

import csv
import io
from datetime import timedelta

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import AppointmentStatus, ConversationCategory, ConversationChannel


def _rows(text: str) -> list[list[str]]:
    assert text.startswith("﻿")  # BOM, damit Excel Umlaute erkennt
    return list(csv.reader(io.StringIO(text[1:]), delimiter=";"))


def test_exp_01_appointments_csv_with_german_labels(db, client, staff_headers) -> None:
    db.add(
        AppointmentRequest(
            customer_name="Jörg Müller",
            customer_phone="0461 123",
            service_type="Inspektion",
            status=AppointmentStatus.BESTAETIGT,
            reference_code="NW-ABC123",
        )
    )
    db.commit()
    res = client.get("/api/export/terminanfragen.csv", headers=staff_headers)
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/csv")
    assert 'filename="terminanfragen-' in res.headers["content-disposition"]
    rows = _rows(res.content.decode("utf-8"))
    assert rows[0][:3] == ["Vorgangsnummer", "Eingang", "Status"]
    assert rows[1][0] == "NW-ABC123" and rows[1][2] == "Bestätigt" and rows[1][3] == "Jörg Müller"


def test_exp_02_formulas_are_neutralised(db, client, staff_headers) -> None:
    db.add(CallbackRequest(name='=HYPERLINK("http://x")', phone="+49 461 1", reason="@SUM(A1)"))
    db.commit()
    rows = _rows(client.get("/api/export/rueckrufe.csv", headers=staff_headers).content.decode("utf-8"))
    assert rows[1][2].startswith("'=") and rows[1][4].startswith("'@")
    assert rows[1][3] == "'+49 461 1"  # Telefonnummer bleibt lesbar, wird aber nicht als Formel gedeutet


def test_exp_03_conversations_without_transcript(db, client, staff_headers) -> None:
    start = now_local().replace(microsecond=0)
    db.add(
        Conversation(
            channel=ConversationChannel.WEB,
            category=ConversationCategory.TERMINWUNSCH,
            started_at=start,
            ended_at=start + timedelta(minutes=3),
            summary="Kunde möchte Inspektion",
            transcript="GEHEIM",
        )
    )
    db.commit()
    text = client.get("/api/export/gespraeche.csv", headers=staff_headers).content.decode("utf-8")
    rows = _rows(text)
    assert rows[1][2] == "3,0" and rows[1][3] == "Web-Anruf" and rows[1][4] == "Terminwunsch"
    assert "GEHEIM" not in text


def test_exp_04_login_required_and_unknown_kind(client, staff_headers) -> None:
    assert client.get("/api/export/gespraeche.csv").status_code == 401
    assert client.get("/api/export/benutzer.csv", headers=staff_headers).status_code == 404
