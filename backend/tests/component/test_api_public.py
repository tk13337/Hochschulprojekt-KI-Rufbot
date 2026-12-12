"""CT-PUB: Öffentliche Endpunkte für die Firmen-Webseite (ohne Anmeldung)."""


def test_public_company_has_website_fields(client) -> None:
    """CT-PUB-01: Stammdaten inkl. Beschreibung und E-Mail, ohne Login abrufbar."""
    res = client.get("/api/public/company")
    assert res.status_code == 200
    body = res.json()
    assert body["is_demo_data"] is False
    assert body["description"] and body["email"].endswith(".test")
    assert "store_transcripts" not in body  # interne Einstellungen bleiben intern


def test_public_knowledge_lists_active_entries_without_keywords(client) -> None:
    """CT-PUB-02: Wissensbasis öffentlich lesbar – nur Kategorie, Titel, Inhalt; keine internen Suchbegriffe."""
    res = client.get("/api/public/knowledge")
    assert res.status_code == 200
    entries = res.json()
    assert len(entries) == 131  # 18 Grund-, 17 Detail-, 15 Reifen-, 44 Ölmengen-, 16 Ratgeber-, 21 Zahnriemeneinträge
    assert set(entries[0]) == {"id", "category", "title", "content"}
    assert {"leistungen", "preise", "faq"} <= {e["category"] for e in entries}


def test_public_knowledge_hides_inactive_entries(client, staff_headers) -> None:
    """CT-PUB-03: Deaktivierte Einträge erscheinen weder beim Bot noch auf der Webseite."""
    entries = client.get("/api/public/knowledge").json()
    target = next(e for e in entries if e["title"] == "Ersatzwagen")
    client.patch(f"/api/knowledge/{target['id']}", json={"is_active": False}, headers=staff_headers)
    titles = {e["title"] for e in client.get("/api/public/knowledge").json()}
    assert "Ersatzwagen" not in titles


def test_public_knowledge_is_read_only(client) -> None:
    """CT-PUB-04: Öffentlich nur lesen – Ändern bleibt Mitarbeitern vorbehalten."""
    assert client.post("/api/public/knowledge", json={}).status_code == 405
    assert client.post("/api/knowledge", json={"category": "faq", "title": "x", "content": "y"}).status_code == 401
