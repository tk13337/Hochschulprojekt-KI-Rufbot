"""CT-MARK-01 bis CT-MARK-04: Markierungen an Gesprächen, Terminanfragen und Rückrufwünschen (US-37)."""

APPT = {"customer_name": "Markierung Test", "customer_phone": "0461 223344", "service_type": "Unfallschaden"}
CB = {"name": "Markierung Test", "phone": "0170 1234567", "reason": "Rückfrage zum Gutachten"}


def _post(client, headers, path: str, body: dict) -> dict:
    res = client.post(path, json=body, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


def _mark(client, headers, path: str, marker: str | None) -> dict:
    res = client.patch(path, json={"marker": marker}, headers=headers)
    assert res.status_code == 200, res.text
    return res.json()


def test_mark_set_filter_and_remove(client, staff_headers) -> None:
    """CT-MARK-01: Markierung setzen, danach filtern und wieder entfernen – für alle drei Vorgangsarten."""
    appt = _post(client, staff_headers, "/api/appointments", APPT)
    cb = _post(client, staff_headers, "/api/callbacks", CB)
    conv = _post(client, staff_headers, "/api/conversations", {"caller_name": "Markierung Test"})
    _post(client, staff_headers, "/api/callbacks", {**CB, "reason": "Ohne Markierung"})
    assert appt["marker"] is None

    for path, item in (("appointments", appt), ("callbacks", cb), ("conversations", conv)):
        assert _mark(client, staff_headers, f"/api/{path}/{item['id']}", "unfall_versicherung")["marker"] == (
            "unfall_versicherung"
        )
        listed = client.get(f"/api/{path}?marker=unfall_versicherung", headers=staff_headers).json()
        assert [x["id"] for x in listed] == [item["id"]]
        assert client.get(f"/api/{path}?marker=dringend", headers=staff_headers).json() == []
        assert _mark(client, staff_headers, f"/api/{path}/{item['id']}", None)["marker"] is None


def test_unknown_marker_is_rejected(client, staff_headers) -> None:
    """CT-MARK-02: Nur die festen Markierungen sind erlaubt."""
    cb = _post(client, staff_headers, "/api/callbacks", CB)
    assert client.patch(f"/api/callbacks/{cb['id']}", json={"marker": "chef"}, headers=staff_headers).status_code == 422
    assert client.get("/api/callbacks?marker=chef", headers=staff_headers).status_code == 422


def test_sidebar_counts_only_open_items(client, staff_headers) -> None:
    """CT-MARK-03: Seitenleiste zählt offene Vorgänge je Markierung; erledigte fallen heraus."""
    cb = _post(client, staff_headers, "/api/callbacks", CB)
    appt = _post(client, staff_headers, "/api/appointments", APPT)
    _mark(client, staff_headers, f"/api/callbacks/{cb['id']}", "dringend")
    _mark(client, staff_headers, f"/api/appointments/{appt['id']}", "dringend")
    counts = client.get("/api/dashboard/stats", headers=staff_headers).json()["marker_counts"]
    assert counts == {"dringend": 2, "unfall_versicherung": 0, "wartet_auf_teile": 0, "rueckfrage_kunde": 0}

    client.patch(f"/api/callbacks/{cb['id']}", json={"status": "erledigt"}, headers=staff_headers)
    client.post(f"/api/appointments/{appt['id']}/status", json={"status": "abgelehnt"}, headers=staff_headers)
    assert client.get("/api/dashboard/stats", headers=staff_headers).json()["marker_counts"]["dringend"] == 0


def test_marker_change_is_in_history(client, staff_headers, staff_user) -> None:
    """CT-MARK-04: Setzen und Entfernen stehen mit Namen im Verlauf, nicht als „Angaben bearbeitet“."""
    appt = _post(client, staff_headers, "/api/appointments", APPT)
    _mark(client, staff_headers, f"/api/appointments/{appt['id']}", "wartet_auf_teile")
    _mark(client, staff_headers, f"/api/appointments/{appt['id']}", None)
    history = client.get(f"/api/activity/appointment/{appt['id']}", headers=staff_headers).json()
    messages = [h["message"] for h in history]
    assert "Markierung gesetzt: Wartet auf Teile" in messages and "Markierung entfernt" in messages
    assert not any(m.startswith("Angaben bearbeitet") for m in messages)
    assert all(h["actor"] == staff_user.full_name for h in history if h["message"].startswith("Markierung"))
