# KI-Rufbot – KI-Telefonassistent für Kfz-Werkstätten

Software-Projekt an der Hochschule Flensburg, WS 2026/27 (Prof. Kai Petersen).
Beispielbetrieb: das fiktive Unternehmen **NordWerk Kfz-Service**.

Der KI-Rufbot nimmt Anrufe und Sprachanfragen entgegen: Er beantwortet Fragen aus einer Wissensbasis,
nimmt Terminanfragen mit freiem Zeitfenster auf und erfasst Rückrufwünsche. Mitarbeitende bearbeiten
alles im Dashboard. Kundinnen und Kunden sehen den Status ihres Termins auf einer eigenen Statusseite.

| | Online-Version |
|---|---|
| Webseite und Dashboard | https://ki-rufbot.vercel.app |
| Backend (REST-API) | https://ki-rufbot-backend.vercel.app (Health-Check: `/api/health`) |
| Datenbank | Neon PostgreSQL (Frankfurt) |

Zugangsdaten für das Dashboard (je ein Konto mit der Rolle Admin und Mitarbeiter) schickt das Team dem Prüfer direkt; sie stehen nicht im Repository.

---

## Funktionen

**Für Anrufende (Webseite und Sprach-KI)**
- Gespräch mit der Sprach-KI im Browser (ElevenLabs), erst nach dem Hinweis, dass eine KI antwortet
- Antworten zu Öffnungszeiten, Leistungen, Preisen, Anfahrt usw. aus der Wissensbasis, auch übliche Reifengrößen gängiger Modelle
- Terminanfrage mit freiem Zeitfenster aus dem Kalender, Rückrufwunsch
- Freigegebene Routineleistungen (Standard: Reifen- und Ölwechsel) bucht die KI bei freiem Zeitfenster direkt verbindlich
- Termin-Statusseite: Status einsehen, Termin absagen, anderen Termin wünschen
- Heller und dunkler Modus für Webseite und Dashboard (Umschalter in der Kopfzeile; ohne Wahl gilt die Einstellung des Systems)
- E-Mails bei Bestätigung, Absage, neuem Vorschlag und Erinnerung am Vortag (Brevo)

**Für Mitarbeitende (Dashboard)**
- Übersicht mit Kennzahlen, Gespräche mit Zusammenfassung, Terminanfragen, Rückrufwünsche, Kalender
- Listen nach Tag filtern, abgearbeitete Vorgänge einzeln oder gesammelt löschen (mit Rückfrage)
- Kundenübersicht mit fester Kundennummer (K-10001 …), Filtern für offene Vorgänge, Stamm- und Neukunden
- Suche (Strg+K) über Kunden, Kundennummern, Telefonnummern und Vorgangsnummern; Kundenhistorie je Kunde
- KI-Qualität: automatische Auswertung jedes KI-Gesprächs (Anliegen erkannt, Antwort aus der Wissensbasis, Termin aufgenommen, Übernahme durch Mitarbeitende) und Liste der Fragen, die in der Wissensbasis fehlen
- Verlauf „wer hat was wann“ an jeder Terminanfrage und jedem Rückrufwunsch
- Live-Hinweise bei neuen Anfragen (optional mit Ton und Desktop-Benachrichtigung)
- Tagesplan zum Ausdrucken und Abhaken (Termine und Rückrufe als erledigt markieren), Statistik, CSV-Export für Excel
- Wissensbasis pflegen, Firmendaten und Öffnungszeiten, direkt buchbare Leistungen, Benutzerverwaltung (nur Admin)

**Datenschutz und Sicherheit**
- Automatische Löschung nach Frist, Kennzeichnung von KI-Gesprächen
- Passwörter gehasht, Anmeldung per Token, Bremse gegen Passwort-Raten, CSV-Formelschutz
- API-Schlüssel der Sprach-KI nur im Backend, nie im Browser

---

## Aufbau

```
Browser ──► Frontend (Next.js, Vercel) ──► Backend (FastAPI, Vercel) ──► PostgreSQL (Neon)
   │                                          ▲     │
   └── Sprachgespräch ──► ElevenLabs ─────────┘     └──► Brevo (E-Mail)
                (Tool-Aufrufe leitet der Browser ans Backend weiter)
```

| Ordner | Inhalt |
|---|---|
| `backend/app/api/routes/` | REST-Endpunkte (eine Datei je Fachbereich) |
| `backend/app/services/` | Fachlogik (Termine, Rückrufe, Kalender, Suche, Verlauf, Statistik …) |
| `backend/app/models/`, `schemas/` | Datenbankmodelle (SQLAlchemy) und Ein-/Ausgabeformate (Pydantic) |
| `backend/app/voice/` | Anbindung der Sprach-KI und die Tools, die der Bot im Gespräch aufruft |
| `backend/app/notifications/` | E-Mail-Versand und Vorlagen |
| `backend/migrations/` | Datenbank-Migrationen (Alembic) |
| `backend/tests/` | Unit-, Komponenten- und Akzeptanztests (pytest) |
| `frontend/app/` | Seiten: Webseite `(site)/`, `login/`, `dashboard/*` |
| `frontend/components/` | Bausteine, nach Fachbereich gruppiert |
| `frontend/tests/`, `frontend/e2e/` | Vitest-Tests und Browser-Tests (Playwright) |
| `voice-agent/` | Systemprompt und Tool-Konfiguration der Sprach-KI |
| `docs/` | Anforderungen, Architektur, Tests, Management, Bereitstellung, Coding-Guidelines |
| `scripts/` | Einrichtung und Migration der Online-Datenbank |

---

## Lokal starten

Voraussetzungen: **Python 3.12+**, **Node.js 20+**, Git. Windows-Befehle (PowerShell).

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements-dev.txt
copy ..\.env.example ..\.env       # danach Werte in .env eintragen (JWT_SECRET usw.)
.\.venv\Scripts\python -m alembic upgrade head
.\.venv\Scripts\python -m app.seed  # Testdaten NordWerk + Admin-Konto
.\.venv\Scripts\python -m uvicorn app.main:app --reload
```

- Ohne `DATABASE_URL` wird eine lokale SQLite-Datei verwendet.
- Ist `ADMIN_PASSWORD` leer, erzeugt das Seeding ein Zufallspasswort und speichert es in
  `backend/.local_admin_password.txt` (nicht im Git).
- API-Dokumentation: http://localhost:8000/docs
- Ohne ElevenLabs- und Brevo-Schlüssel läuft alles im Demo-Modus: E-Mails werden nur simuliert.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Öffnet http://localhost:3000. Das Backend wird unter http://localhost:8000 erwartet
(anders: `NEXT_PUBLIC_API_URL` in `frontend/.env.local`, Vorlage `frontend/.env.example`).

---

## Tests und Prüfungen

| Befehl (im jeweiligen Ordner) | Was geprüft wird |
|---|---|
| `.\.venv\Scripts\python -m pytest` (backend) | Unit-, Komponenten- und Akzeptanztests des Backends |
| `.\.venv\Scripts\ruff check .` (backend) | Coding-Standard Python |
| `npm test` (frontend) | Unit- und Komponententests (Vitest) |
| `npm run lint`, `npm run typecheck` (frontend) | ESLint und TypeScript |
| `npm run e2e` (frontend) | Browser-Tests mit eigenem Backend und frischer Testdatenbank (Ports 8100/3100) |

Die Tests verschicken keine echten E-Mails und rufen keine kostenpflichtigen Dienste auf.
Bei jedem Push laufen Lint und Tests automatisch über GitHub Actions (`.github/workflows/ci.yml`).

---

## Online-Bereitstellung

Siehe [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Kurz:

1. Bei Änderungen am Datenmodell zuerst die Online-Datenbank migrieren:
   `powershell -ExecutionPolicy Bypass -File scripts\migrate_remote_db.ps1`
2. Danach Backend, dann Frontend deployen (`npx vercel deploy --prod` im jeweiligen Ordner).

Die Reihenfolge ist wichtig: Neuer Backend-Code erwartet die neuen Tabellen.

---

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [docs/requirements/PRODUCT_REQUIREMENTS.md](docs/requirements/PRODUCT_REQUIREMENTS.md) | Anforderungen: Stakeholder, Use Cases, User Stories, NFR, Gesprächsszenarien |
| [docs/requirements/REQUIREMENTS_TRACEABILITY.md](docs/requirements/REQUIREMENTS_TRACEABILITY.md) | Rückverfolgbarkeit Anforderung → Code → Test |
| [docs/requirements/PROFESSOR_REQUIREMENTS.md](docs/requirements/PROFESSOR_REQUIREMENTS.md) | Anforderungen aus der Aufgabenstellung |
| [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) | Architektur und Entwurf (UML-Diagramme) |
| [docs/architecture/DECISIONS.md](docs/architecture/DECISIONS.md) | Architekturentscheidungen (ADR) mit Literatur |
| [docs/testing/TESTING.md](docs/testing/TESTING.md) | Teststrategie, Testfallkatalog, Ergebnisse |
| [docs/testing/REVIEW_GUIDELINES.md](docs/testing/REVIEW_GUIDELINES.md) | Review-Checklisten; Protokoll in [REVIEW_LOG.md](docs/testing/REVIEW_LOG.md) |
| [docs/testing/USER_TESTS.md](docs/testing/USER_TESTS.md) | Leitfaden für Nutzertests |
| [docs/management/MANAGEMENT.md](docs/management/MANAGEMENT.md) | Projektmanagement, Risiken, Probleme, Reflexion |
| [docs/management/PROJECT_STATISTICS.md](docs/management/PROJECT_STATISTICS.md) | Statistik aus Git (`python scripts/git_stats.py`) |
| [docs/feedback/FEEDBACK_LOG.md](docs/feedback/FEEDBACK_LOG.md) | Feedback von Kunden und Experten |
| [docs/CODING_GUIDELINES.md](docs/CODING_GUIDELINES.md) | Coding-Standards und ihre Begründung |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Online-Bereitstellung (Vercel + Neon) |
| [docs/testing/MANUAL_TEST_LOG.md](docs/testing/MANUAL_TEST_LOG.md) | Manuelle Tests mit Ergebnis |
| [docs/testing/DEFECT_LOG.md](docs/testing/DEFECT_LOG.md) | Gefundene Fehler, Ursache und Behebung |

## Team

Hochschule Flensburg, WS 2026/27.

| Name | GitHub |
|---|---|
| Tom | [@tk13337](https://github.com/tk13337) |
| Mohammad | [@Mo-Aldaas](https://github.com/Mo-Aldaas) |
| Akram | [@akmo08](https://github.com/akmo08) |
