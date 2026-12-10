"""Kundennummer und Kundenübersicht (US-32, ADR-15)."""

from datetime import timedelta

from app.core.time import now_local
from app.models import CallbackRequest, Customer
from tests.conftest import future_slot


def _callback(client, headers, name: str, phone: str) -> dict:
    res = client.post("/api/callbacks", json={"name": name, "phone": phone, "reason": "Rückfrage"}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def _appointment(client, headers, name: str, phone: str, **extra) -> dict:
    body = {"customer_name": name, "customer_phone": phone, "service_type": "Inspektion", **extra}
    res = client.post("/api/appointments", json=body, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def _overview(client, headers, **params) -> dict:
    res = client.get("/api/customers/overview", params=params, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_ct_cust_01_first_contact_creates_customer_number(client, staff_headers, db) -> None:
    """CT-CUST-01: Erster Kontakt legt den Kunden mit Nummer an; weitere Kontakte derselben Nummer nicht."""
    appt = _appointment(client, staff_headers, "Tina Test", "0461 555000", customer_email="tina@beispiel.test")
    assert appt["customer_number"] == "K-10001"

    cb = _callback(client, staff_headers, "Tina T.", "+49 461 555000")  # andere Schreibweise, gleiche Nummer
    assert cb["customer_number"] == "K-10001"
    other = _callback(client, staff_headers, "Otto Ohne", "0170 9999999")
    assert other["customer_number"] == "K-10002"

    conv = client.post(
        "/api/conversations", json={"caller_name": "Tina", "caller_phone": "0461 555000"}, headers=staff_headers
    ).json()
    assert conv["customer_number"] == "K-10001"

    customers = db.query(Customer).order_by(Customer.id).all()
    assert [c.number for c in customers] == ["K-10001", "K-10002"]
    # Name = zuletzt genannter, E-Mail bleibt erhalten
    assert (customers[0].name, customers[0].email) == ("Tina", "tina@beispiel.test")

    # Nur ein Statuswechsel ändert die Kundendaten nicht
    client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers)
    db.refresh(customers[0])
    assert customers[0].name == "Tina"


def test_ct_cust_02_overview_counts_filters_and_sorting(client, staff_headers, db) -> None:
    """CT-CUST-02: Kennzahlen je Kunde, Filter offen/stamm/neu, Suche und Sortierung."""
    slot = future_slot(10, 0)
    appt = _appointment(client, staff_headers, "Anna Alt", "0461 111111", requested_start=slot.isoformat())
    res = client.post(f"/api/appointments/{appt['id']}/status", json={"status": "bestaetigt"}, headers=staff_headers)
    assert res.status_code == 200, res.text
    _callback(client, staff_headers, "Anna Alt", "0461 111111")
    old = _callback(client, staff_headers, "Bernd Bald", "0461 222222")
    client.patch(f"/api/callbacks/{old['id']}", json={"status": "erledigt"}, headers=staff_headers)
    # Bernd ist seit 60 Tagen Kunde -> kein Neukunde
    db.get(CallbackRequest, old["id"]).created_at = now_local() - timedelta(days=60)
    db.commit()

    data = _overview(client, staff_headers)
    assert (data["total"], data["with_open"], data["regulars"], data["new_customers"]) == (2, 1, 1, 1)
    anna = next(c for c in data["customers"] if c["name"] == "Anna Alt")
    assert (anna["number"], anna["appointments"], anna["callbacks"], anna["conversations"]) == ("K-10001", 1, 1, 0)
    assert anna["open_items"] == 1  # bestätigter Termin zählt nicht als offen, der Rückruf schon
    assert anna["next_appointment"].startswith(slot.isoformat()[:16])

    def names(**params) -> list[str]:
        return [c["name"] for c in _overview(client, staff_headers, **params)["customers"]]

    assert names(filter="offen") == ["Anna Alt"]
    assert names(filter="stamm") == ["Anna Alt"]
    assert names(filter="neu") == ["Anna Alt"]
    assert names(q="bernd") == ["Bernd Bald"]
    assert names(q="K-10002") == ["Bernd Bald"]
    assert names(q="10001") == ["Anna Alt"]
    assert names(q="222 222") == ["Bernd Bald"]
    assert names(sort="name") == ["Anna Alt", "Bernd Bald"]
    assert names(sort="nummer") == ["Anna Alt", "Bernd Bald"]
    assert names(sort="kontakte")[0] == "Anna Alt"
    assert client.get("/api/customers/overview", params={"filter": "x"}, headers=staff_headers).status_code == 422
    assert client.get("/api/customers/overview").status_code == 401


def test_ct_cust_03_last_contact_deleted_removes_customer_number_not_reused(client, staff_headers, db) -> None:
    """CT-CUST-03: Wird der letzte Kontakt gelöscht, verschwindet der Kunde; die Nummer wird nicht neu vergeben."""
    cb = _callback(client, staff_headers, "Kurz Kunde", "0461 333333")
    client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers)
    res = client.post("/api/callbacks/delete-finished", json={"ids": [cb["id"]]}, headers=staff_headers)
    assert res.status_code == 200, res.text
    assert db.query(Customer).count() == 0

    again = _callback(client, staff_headers, "Kurz Kunde", "0461 333333")
    assert again["customer_number"] == "K-10002"


def test_ct_cust_04_phone_change_moves_contact_to_other_customer(client, staff_headers, db) -> None:
    """CT-CUST-04: Geänderte Telefonnummer -> Kontakt gehört zum neuen Kunden, verwaister Kunde wird gelöscht."""
    appt = _appointment(client, staff_headers, "Vera Vertippt", "0461 444444")
    res = client.patch(f"/api/appointments/{appt['id']}", json={"customer_phone": "0461 444445"}, headers=staff_headers)
    assert res.status_code == 200, res.text
    assert res.json()["customer_number"] == "K-10002"
    assert [c.phone for c in db.query(Customer).all()] == ["+49461444445"]


def test_ct_cust_05_search_and_history_show_customer_number(client, staff_headers) -> None:
    """CT-CUST-05: Suche findet Kunden über die Kundennummer; Kundenhistorie zeigt sie an."""
    _appointment(client, staff_headers, "Sina Such", "0461 666666")
    _callback(client, staff_headers, "Sina Such", "0461 666666")

    res = client.get("/api/search", params={"q": "K-10001"}, headers=staff_headers)
    assert res.status_code == 200, res.text
    body = res.json()
    assert [(c["number"], c["name"], c["contacts"]) for c in body["customers"]] == [("K-10001", "Sina Such", 2)]
    assert len(body["hits"]) == 2

    history = client.get("/api/customers", params={"phone": "0461 666666"}, headers=staff_headers).json()
    assert history["number"] == "K-10001"
