---
file: implementation
kind: Implementierung
title: Implementierungsdokumentation
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

## Zweck des Dokuments

Dieses Dokument gehört zum Abgabeteil „Implementierung“. Abgegeben werden der Ordner mit dem
Quellcode und der Link zum Repository (Kursbeschreibung §10). Es ist der Einstieg in den Quellcode
und beschreibt:
- wie die lauffähige Software erreicht und gestartet wird
- wie der Code aufgebaut ist und wie er die Architektur umsetzt
- wie er dokumentiert ist
- welche Coding-Standards gelten, warum, und wie sie durchgesetzt werden

Hauptergebnis der Rolle „Implementierung“ sind laut Kursbeschreibung (§3.1) der Quellcode und
dessen Dokumentation.

| | |
|---|---|
| **Repository** | https://github.com/tk13337/Hochschulprojekt-KI-Rufbot (Branch `main`) |
| **Online-Version** | https://ki-rufbot.vercel.app (Webseite, Statusseite, Dashboard unter `/login`) |
| **Backend online** | https://ki-rufbot-backend.vercel.app (OpenAPI-Beschreibung unter `/docs`) |

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §7.3 und §8) | Wo in diesem Dokument |
|---|---|
| Implementierung konsistent mit Architektur/Entwurf | Konsistenz mit der Architektur |
| Projekt gut strukturiert (kein Monolith in einer Datei) | Projektstruktur und Umfang |
| Quellcode gut dokumentiert (Ein-/Ausgaben, Rolle einer Klasse erkennbar) | Dokumentation im Quellcode |
| Coding-Standards vereinbart, begründet und durchgesetzt | Coding-Guidelines; Durchsetzung |
| Kontinuierliche Commits; Arbeit auf mehrere Teammitglieder verteilt | Versionsverwaltung und Beiträge |
| Lauffähige Software inkl. kurzer Start-/Installationsanleitung (§10) | Lauffähige Software und Start |

# Lauffähige Software und Start

## Online

Die Software ist dauerhaft online erreichbar. Es muss nichts installiert werden:

| Teil | Adresse | Hinweis |
|---|---|---|
| Webseite mit Sprach-KI | https://ki-rufbot.vercel.app | Knopf „Jetzt anrufen“, dann „Jetzt mit unserem Rufbot sprechen“; braucht Mikrofonfreigabe im Browser |
| Termin-Statusseite | https://ki-rufbot.vercel.app/termin | Vorgangsnummer und Telefonnummer einer Terminanfrage |
| Dashboard | https://ki-rufbot.vercel.app/login | Zugangsdaten für beide Rollen (Admin und Mitarbeiter) schickt das Team dem Prüfer direkt (nicht im Repository, aus Sicherheitsgründen) |

Ohne Guthaben bei der Sprach-KI zeigt die Webseite eine verständliche Meldung (DEF-013). Dashboard,
Termine und Rückrufe funktionieren unabhängig davon.

## Lokal starten

<!-- include: ../../README.md | from: Lokal starten | level: 2 -->

## Online-Bereitstellung

<!-- include: ../../README.md | from: Online-Bereitstellung | level: 2 -->

# Projektstruktur und Umfang

## Aufbau

<!-- include: ../../README.md | from: Aufbau | level: 2 -->

## Umfang (Stand 29.12.2026)

| Bereich | Dateien | Zeilen |
|---|---|---|
| Backend-Anwendung (`backend/app`, Python) | 94 | 8 148 |
| Backend-Tests (`backend/tests`) | 42 | 3 812 |
| Datenbank-Migrationen (`backend/migrations/versions`) | 10 | – |
| Frontend-Anwendung (`frontend/app`, `components`, `lib`, TypeScript) | 76 | 11 581 |
| Frontend-Tests (`frontend/tests`, `frontend/e2e`) | 20 | 2 275 |

Der Code ist auf viele kleine Dateien mit je einer Aufgabe verteilt. Die größten Dateien sind die
Seite der Terminanfragen im Dashboard (633 Zeilen) und die Tool-Definitionen der Sprach-KI
(605 Zeilen). Keine Datei enthält mehr als einen Fachbereich.

# Konsistenz mit der Architektur

Die Ordnerstruktur bildet die Bausteine aus der Architekturdokumentation eins zu eins ab:

| Baustein (Architekturdokumentation) | Umsetzung im Code |
|---|---|
| API-Schicht (dünne Routen) | `backend/app/api/routes/` – eine Datei je Fachbereich, 14 Module |
| Rechteprüfung (`CurrentUser`, `AdminUser`) | `backend/app/api/deps.py` |
| Fachlogik (Services) | `backend/app/services/` – ein Service je Fachobjekt, z. B. `appointment_service.py` mit dem Zustandsautomaten |
| Adapter zu externen Diensten | `backend/app/voice/providers.py` (ElevenLabs), `backend/app/notifications/providers.py` (Brevo, Demo) |
| Bot-Tools | `backend/app/voice/tools.py` (`TOOL_DEFINITIONS`, `TOOL_HANDLERS`) |
| Datenschicht | `backend/app/models/` (SQLAlchemy), `backend/app/schemas/` (Pydantic), `backend/migrations/` (Alembic) |
| Querschnitt | `backend/app/core/` (Konfiguration, Sicherheit, Fehler, Zeit, Rate-Limit) |
| Frontend-Seiten | `frontend/app/(site)/`, `frontend/app/login/`, `frontend/app/dashboard/*` |
| Frontend-Bausteine | `frontend/components/*` nach Bereich, `frontend/lib/api.ts` als einziger HTTP-Zugang |

Die **Abhängigkeitsregel** der Schichtenarchitektur wird eingehalten:
- Services importieren nichts aus `api/`.
- Fachliche Fehler werden als `DomainError` geworfen und erst in `main.py` in HTTP-Statuscodes
  übersetzt.
- Externe Dienste sind nur über die Fabrikfunktionen `get_voice_provider` und `get_email_provider`
  erreichbar.

Die Traceability-Matrix in der Architektur- und der Anforderungsdokumentation nennt zu jeder
Anforderung die realisierenden Dateien.

# Dokumentation im Quellcode

## Regeln

- **Backend:** Jedes Modul, jede öffentliche Klasse und jede öffentliche Funktion hat einen
  Docstring. Er beschreibt die Aufgabe und, wo nicht offensichtlich, Ein- und Ausgaben, Fehlerfälle
  und Nebenwirkungen.
- **Durchsetzung:** ruff prüft die Regeln D100, D101, D102, D103 und D107 (Module, Klassen,
  Methoden, Funktionen, Konstruktoren) bei jedem Push. Ein fehlender Docstring lässt die CI fehlschlagen.
- **Prüfung der Inhalte:** Ob die Docstrings mit dem Code übereinstimmen, wurde stichprobenartig
  gegen den Quelltext geprüft (Checkliste C der Review-Richtlinien).
- **Frontend:** Jede Datei in `app/`, `components/` und `lib/` beschreibt ihre Aufgabe in einem
  Kommentar, und jede exportierte Funktion, Komponente und Klasse hat einen eigenen Kommentar
  `/** … */`. Ausgenommen sind nur die Symbole in `components/ui/icons.tsx`, deren Name sie
  vollständig beschreibt (`IconCalendar` …). ESLint prüft das mit der Regel `jsdoc/require-jsdoc`
  bei jedem Push. Typen in `lib/types.ts` dokumentieren die Datenformate der API.
- **Kommentare im Code** erklären das *Warum* (z. B. Schutz vor Datenlecks, Grund für eine Grenze),
  nicht das *Was*.

## Beispiel Backend: Modul- und Funktionsdokumentation

Der Modul-Docstring der Terminverwaltung zeigt den Zustandsautomaten direkt im Code
(`backend/app/services/appointment_service.py`):

```python
"""Terminverwaltung.

Zustandsautomat einer Terminanfrage::

    offen ──► vorgeschlagen ──► bestaetigt ──► erledigt
      │            │   ▲             │
      │            ▼   │             ▼
      └──────► abgelehnt ◄───────────┘
                (vorgeschlagen ──► offen: Zeitfenster freigeben)

* Grundsätzlich setzt ein Mitarbeiter ``bestaetigt`` – der Bot erzeugt ``vorgeschlagen`` (Kunde hat
  ein freies Zeitfenster gewählt). Ausnahme: Routineleistungen, die die Werkstatt in den Einstellungen
  freigegeben hat, bestätigt der Bot direkt (``auto_confirm_routine``, Regeln in ``routine_services``).
* Ein vorgeschlagenes oder bestätigtes Zeitfenster ist im Kalender belegt.
"""
```

```python
def change_status(
    db: Session, appointment_id: int, target: AppointmentStatus, staff_note: str | None = None
) -> AppointmentRequest:
    """Wechselt den Status nach Statusmodell; gibt bei Absage/Ablehnung das Zeitfenster frei."""
```

## Beispiel Frontend: Kopfkommentar

```tsx
/**
 * Live-Hinweise bei neuen Vorgängen (Terminanfrage, Rückrufwunsch, Gespräch).
 *
 * Das Dashboard-Layout fragt ohnehin alle 30 s die Kennzahlen ab; `useLiveAlerts().handle`
 * vergleicht die „letzten Aktivitäten“ mit dem bisher Gesehenen. Beim ersten Laden wird nichts
 * gemeldet (sonst gäbe es nach jedem Login eine Flut von Hinweisen).
 */
```

## Schnittstellendokumentation

Die REST-API dokumentiert sich selbst. FastAPI erzeugt aus den Typen und Docstrings eine
OpenAPI-Beschreibung, die unter `/docs` im Browser bedienbar ist. Die Architekturdokumentation
enthält eine daraus erzeugte Liste aller Endpunkte mit Zugriffsschutz.

# Coding-Guidelines

Die Coding-Guidelines wurden im Team vereinbart und sind im Repository festgehalten
(`docs/CODING_GUIDELINES.md`). Sie sind hier vollständig wiedergegeben.

<!-- include: ../CODING_GUIDELINES.md | level: 1 -->

# Durchsetzung der Standards

Standards, die nur auf dem Papier stehen, werden nicht eingehalten. Deshalb prüft GitHub Actions
bei jedem Push automatisch:

| Prüfung | Werkzeug | Ergebnis bei Verstoß |
|---|---|---|
| Stil, Fehlerquellen, Benennung, Importe, Docstrings (Backend) | `ruff check` | CI rot |
| Formatierung (Backend) | `ruff format --check` | CI rot |
| Lint (Frontend) | ESLint (`npm run lint`) | CI rot |
| Typen (Frontend) | TypeScript (`npm run typecheck`) | CI rot |
| Formatierung (Frontend) | Prettier (`npm run format:check`) | CI rot |
| Verhalten | pytest, Vitest, Playwright | CI rot |

Der letzte vollständige CI-Lauf (Nr. 48610733218, Commit `1680576`, nach dem Umbenennen der Commit-Nachrichten `e7c0280`) war in allen drei Jobs grün.

# Versionsverwaltung und Beiträge

<!-- include: ../management/PROJECT_STATISTICS.md | from: Beiträge je Person | level: 2 -->

<!-- include: ../management/PROJECT_STATISTICS.md | from: Verlauf je Tag | level: 2 -->

<!-- include: ../management/PROJECT_STATISTICS.md | from: Commit-Frequenz | level: 2 -->

<!-- include: ../management/PROJECT_STATISTICS.md | from: Bereiche | level: 2 -->

**Einordnung:** Laut Git stammen alle Commits von einem Konto und verteilen sich auf sechs Tage. Das
erfüllt das Kriterium „kontinuierliche Commits, auf mehrere Teammitglieder verteilt“ nur teilweise:
Das Team hat in gemeinsamen Treffen an einem Rechner gearbeitet; 23 der 51 Commits nennen Mohammad
und Akram als Co-Autoren. Die gleichmäßige Verteilung der Arbeit zeigt das Management-Dokument. Dort stehen auch die vollständige Statistik und ihre Bewertung.

# Fazit

Der Quellcode setzt die Architektur direkt um: Ordner entsprechen Bausteinen, Abhängigkeiten
verlaufen nur in erlaubter Richtung, und externe Dienste sind hinter Schnittstellen gekapselt. Alle
öffentlichen Module, Klassen und Funktionen im Backend sind dokumentiert. Die Coding-Standards sind
begründet und werden bei jedem Push automatisch erzwungen. Die Software läuft online und lässt sich
nach der Anleitung lokal starten.

Schwach ist die Verteilung der Commits im Team; sie ist im Management-Dokument eingeordnet.
