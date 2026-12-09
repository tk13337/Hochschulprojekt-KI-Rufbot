"""Suche im Dashboard und Kundenhistorie (SRCH-01 bis SRCH-05)."""

from datetime import timedelta

from app.core.time import now_local
from app.models import AppointmentRequest, CallbackRequest, Conversation
from app.models.enums import AppointmentStatus, ConversationCategory, ConversationChannel

PHONE = "+49461987654"


def _seed(db) -> None:
    now = now_local()
    db.add_all(
        [
            AppointmentRequest(
                customer_name="Jörg Petersen",
                customer_phone=PHONE,
                customer_email="joerg@example.test",
                service_type="Inspektion",
                status=AppointmentStatus.BESTAETIGT,
                reference_code="NW-SUCH01",
            ),
            CallbackRequest(name="Jörg Petersen", phone=PHONE, reason="Rückfrage zur Rechnung"),
            Conversation(
                channel=ConversationChannel.WEB,
                category=ConversationCategory.TERMINWUNSCH,
                caller_name="Jörg Petersen",
                caller_phone=PHONE,
                summary="Möchte Inspektion",
                started_at=now - timedelta(days=2),
                ended_at=now - timedelta(days=2, minutes=-3),
            ),
            CallbackRequest(name="Anna Andere", phone="+49461111222", reason="Reifenwechsel 50% Rabatt?"),
        ]
    )
    db.commit()


def test_srch_01_finds_by_name_phone_and_reference(db, client, staff_headers) -> None:
    _seed(db)
    for q in ["petersen", "0461 987", "NW-SUCH01"]:
        res = client.get("/api/search", params={"q": q}, headers=staff_headers)
        assert res.status_code == 200, q
        body = res.json()
        assert body["customers"][0]["phone"] == PHONE, q
        assert body["customers"][0]["contacts"] == 3, q
    kinds = {
        h["kind"] for h in client.get("/api/search", params={"q": "petersen"}, headers=staff_headers).json()["hits"]
    }
    assert kinds == {"appointment", "callback", "conversation"}


def test_srch_02_wildcards_are_literal(db, client, staff_headers) -> None:
    _seed(db)
    hits = client.get("/api/search", params={"q": "50%"}, headers=staff_headers).json()["hits"]
    assert [h["title"] for h in hits] == ["Anna Andere"]  # „%“ ist kein Joker, findet nicht alles


def test_srch_03_customer_history_timeline(db, client, staff_headers) -> None:
    _seed(db)
    res = client.get("/api/customers", params={"phone": "0461 987654"}, headers=staff_headers)
    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "Jörg Petersen" and body["email"] == "joerg@example.test"
    assert (body["appointments"], body["callbacks"], body["conversations"]) == (1, 1, 1)
    times = [h["timestamp"] for h in body["timeline"]]
    assert times == sorted(times, reverse=True)


def test_srch_04_unknown_or_invalid_phone(db, client, staff_headers) -> None:
    assert client.get("/api/customers", params={"phone": "0461 000"}, headers=staff_headers).status_code == 404
    assert client.get("/api/customers", params={"phone": "abc!"}, headers=staff_headers).status_code == 422


def test_srch_05_login_and_min_length(client, staff_headers) -> None:
    assert client.get("/api/search", params={"q": "jo"}).status_code == 401
    assert client.get("/api/search", params={"q": "j"}, headers=staff_headers).status_code == 422
