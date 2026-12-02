# Fehlerprotokoll (Defect Log)

Alle hier aufgeführten Fehler wurden durch **tatsächlich ausgeführte** automatisierte Tests gefunden.
Testlauf: 02.12.2026, `pytest` im Ordner `backend` (Python 3.15.2, Windows 11).

| Ergebnis 1. Lauf | Ergebnis nach Korrektur |
|---|---|
| 89 bestanden, **9 fehlgeschlagen** | **98 bestanden**, 0 fehlgeschlagen |

---

## DEF-001 – Anmeldung mit Demo-Adresse `*.test` unmöglich

| Feld | Inhalt |
|---|---|
| Gefunden durch | CT-AUTH-02, CT-AUTH-03, CT-SET-01, CT-SET-02, CT-SET-03 |
| Schweregrad | **Hoch** – Demo-Administrator kann sich nicht anmelden |
| Schritte zur Reproduktion | `POST /api/auth/login` mit `{"email": "admin@nordwerk-demo.test", "password": "…"}` |
| Erwartetes Verhalten | 200 mit Token (bzw. 401 bei falschem Passwort) |
| Tatsächliches Verhalten | **422** Validierungsfehler |
| Ursache | Pydantic `EmailStr` nutzt `email-validator`, das reservierte Domains wie `.test` standardmäßig ablehnt. |
| Verbesserung | Login nimmt die E-Mail als einfachen Text entgegen (Formatprüfung beim Login ist unnötig). Beim Anlegen von Benutzern eigene Prüfung `Email` mit `test_environment=True`. |
| Erneuter Test | Bestanden (automatisiert) + manuell am laufenden Server: Login als Admin erfolgreich. |

## DEF-002 – Einstellungsseite liefert Serverfehler

| Feld | Inhalt |
|---|---|
| Gefunden durch | CT-SET-01 bis CT-SET-03 |
| Schweregrad | Hoch – `GET /api/settings/company` antwortet mit Fehler |
| Schritte | Testdaten laden, `GET /api/settings/company` aufrufen |
| Erwartet | 200 mit Unternehmensdaten |
| Tatsächlich | `ResponseValidationError`: Feld `phone` länger als 40 Zeichen |
| Ursache | Testdaten (`seed.py`) enthielten `"0461 000000 (Testnummer, nicht erreichbar)"` (42 Zeichen) |
| Verbesserung | Text gekürzt auf `"0461 000000 (Testnummer)"`. Datenbank-Feld und Schema haben dieselbe Längengrenze. |
| Erneuter Test | Bestanden |

## DEF-003 – Frage „Wo seid ihr denn?“ findet die Adresse nicht

| Feld | Inhalt |
|---|---|
| Gefunden durch | UT-KB-06 |
| Schweregrad | Mittel – Bot würde fälschlich sagen, die Adresse sei unbekannt |
| Schritte | `search(db, "Wo seid ihr denn?")` |
| Erwartet | Treffer „Adresse und Anfahrt“ |
| Tatsächlich | Keine Treffer |
| Ursache | Nach Entfernen der Stoppwörter („wo“, „ihr“, „denn“) bleibt nur „seid“, das in keinem Eintrag vorkommt. Grenze der einfachen Schlüsselwortsuche. |
| Verbesserung | Schlüsselwörter des Eintrags um typische Formulierungen ergänzt („seid, sitzt, befindet, liegt“). Bekannte Einschränkung: Die Suche hängt von gepflegten Schlüsselwörtern ab → im Benutzerhandbuch dokumentieren. |
| Erneuter Test | Bestanden |

## DEF-004 – Testhilfsfunktion: Namenskonflikt beim Parameter `name` (Fehler im Testcode)

| Feld | Inhalt |
|---|---|
| Gefunden durch | AT-04, AT-05, AT-06 |
| Schweregrad | Niedrig – Fehler im Test, nicht im Produkt |
| Tatsächlich | `TypeError: tool() got multiple values for argument 'name'` |
| Ursache | Hilfsfunktion `tool(client, headers, name, **args)` – das Tool-Argument `name` (Name des Anrufers) kollidierte mit dem Funktionsparameter. |
| Verbesserung | Parameter umbenannt und als positional-only (`/`) deklariert. |
| Erneuter Test | Bestanden |
