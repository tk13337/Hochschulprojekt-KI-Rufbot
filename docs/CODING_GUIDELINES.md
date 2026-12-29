# Coding-Guidelines

**Projekt:** KI-Rufbot · **Gilt für:** `backend/`, `frontend/`, `voice-agent/`
**Bezug:** PR-13 (Quellcode dokumentiert), PR-14 (Coding-Standards vereinbart, begründet und durchgesetzt)

Jede Regel nennt ihre **Begründung** und wie sie **durchgesetzt** wird. Automatisch geprüfte Regeln
laufen lokal (Befehle unten) und bei jedem Push in GitHub Actions (`.github/workflows/ci.yml`).
Ein Push mit Verstößen wird dort rot markiert.

---

## 1. Werkzeuge

| Bereich | Werkzeug | Konfiguration | Lokal prüfen |
|---|---|---|---|
| Python – Lint | ruff | `backend/ruff.toml` | `.\.venv\Scripts\ruff check .` |
| Python – Format | ruff format | `backend/ruff.toml` | `.\.venv\Scripts\ruff format --check .` |
| TypeScript – Lint | ESLint (Next.js-Regeln, React-Hooks, Kommentarpflicht über `eslint-plugin-jsdoc`) | `frontend/eslint.config.mjs` | `npm run lint` |
| TypeScript – Typen | TypeScript `strict` | `frontend/tsconfig.json` | `npm run typecheck` |
| TypeScript – Format | Prettier | `frontend/.prettierrc.json` | `npm run format:check` |

**Begründung der Werkzeugwahl**
- **ruff** vereint Linter, Import-Sortierung und Formatierer in einem schnellen Werkzeug und ersetzt
  flake8, isort und black. Eine Konfigurationsdatei statt vier. (https://docs.astral.sh/ruff/)
- **ESLint mit `eslint-config-next`** ist der offizielle Standard von Next.js und enthält die Regeln
  für React-Hooks, die typische Fehler wie fehlende Abhängigkeiten in `useEffect` finden.
  (https://nextjs.org/docs/app/api-reference/config/eslint)
- **Prettier** beendet Diskussionen über Formatierung: Es gibt nur eine richtige Form, Reviews
  konzentrieren sich auf den Inhalt. (https://prettier.io/docs/why-prettier)
- **TypeScript `strict`** findet `null`/`undefined`-Fehler schon beim Bauen statt im Browser.

## 2. Gemeinsame Regeln (Backend und Frontend)

| Regel | Begründung | Durchsetzung |
|---|---|---|
| Zeilenlänge **120 Zeichen** | Breite Monitore; deutsche Texte und Typangaben werden sonst unleserlich umbrochen. Gleich in beiden Teilen. | ruff (`line-length`), Prettier (`printWidth`) |
| **Bezeichner auf Englisch**, fachliche Texte für Nutzer auf Deutsch | Englisch passt zu Bibliotheken und Frameworks; die Nutzer der Software sprechen Deutsch. | Review |
| **Statuswerte als deutsche Kleinbuchstaben** (`offen`, `bestaetigt`) | Werte stehen so in Datenbank, API und Oberfläche; keine Übersetzungstabelle zwischen den Schichten. | Enums in `backend/app/models/enums.py` und `frontend/lib/types.ts` |
| **Keine Geheimnisse im Code oder im Git** | API-Schlüssel und Passwörter gehören in `.env` bzw. Vercel-Umgebungsvariablen. `.env` steht in `.gitignore`. | `.gitignore`, Review vor jedem Push |
| **Kein API-Schlüssel im Browser** | Alles mit `NEXT_PUBLIC_` ist öffentlich sichtbar. Schlüssel für ElevenLabs und Brevo nutzt nur das Backend. | Review; `frontend/.env.example` enthält nur die Backend-Adresse |
| **Jede Änderung mit Test** | Fehler sollen beim Entwickeln auffallen, nicht bei Kunden. Neue Funktionen bekommen Tests mit eigener ID (z. B. `SRCH-01`, `E2E-10`). | Review; Tests in CI |

## 3. Backend (Python, FastAPI)

### Schichten

```
api/routes/  →  services/  →  models/ (Datenbank)
     ↑              ↑
  schemas/ (Ein-/Ausgabe, Validierung)
```

| Regel | Begründung |
|---|---|
| **Routen sind dünn:** nur Parameter entgegennehmen, Service aufrufen, Ergebnis zurückgeben | Fachlogik bleibt ohne HTTP testbar; dieselbe Logik nutzen Dashboard, Bot-Tools und Statusseite. |
| **Fachlogik nur in `services/`** | Hohe Kohäsion: alles zu Rückrufen steht in `callback_service.py`. |
| **Pydantic-Schemas für jede Ein- und Ausgabe** | Ungültige Eingaben werden vor der Fachlogik abgewiesen (HTTP 422); die API-Dokumentation entsteht automatisch. |
| **Fachliche Fehler als `DomainError`** (`NotFoundError`, `ConflictError`) statt `HTTPException` in Services | Services kennen kein HTTP; ein zentraler Handler übersetzt in Statuscodes. |
| **Externe Dienste hinter einer Schnittstelle** (`voice/providers.py`, `notifications/`) | Sprach-KI oder E-Mail-Anbieter lassen sich austauschen; Tests laufen mit simulierten Anbietern ohne Kosten. |
| **Datenbankänderungen nur über Alembic-Migrationen** | Lokale, Test- und Online-Datenbank haben nachvollziehbar dasselbe Schema. |
| **Telefonnummern immer über `normalize_phone`** (E.164) | Suche und Kundenhistorie finden dieselbe Nummer in jeder Schreibweise. |
| **Typangaben an allen Funktionen** | Lesbarkeit; Editor und Review erkennen falsche Aufrufe. |

### Benennung (geprüft durch ruff `N`)

- Module, Funktionen, Variablen: `snake_case` · Klassen: `PascalCase` · Konstanten: `UPPER_CASE`
- Services: `<bereich>_service.py`, Funktionen als Verb: `create_callback`, `list_appointments`

### Dokumentation (PR-13)

- **Jedes Modul** beginnt mit einem Docstring: Wofür ist die Datei da?
- **Jede öffentliche Klasse und Funktion** hat einen Docstring: Was tut sie, was kommt zurück,
  welche Fehler können auftreten? Ein Satz genügt, wenn der Name schon viel sagt.
- Kommentare erklären das **Warum**, nicht das Was.
- Durchsetzung: ruff-Regeln `D100`, `D101`, `D102`, `D103`, `D107` (Module, Klassen, Methoden, Funktionen,
  Konstruktoren) für `app/`; Tests und Migrationen sind ausgenommen.

Beispiel:

```python
def get_callback(db: Session, callback_id: int) -> CallbackRequest:
    """Lädt einen Rückrufwunsch. Wirft ``NotFoundError`` (HTTP 404), wenn es ihn nicht gibt."""
```

### Ausgewählte ruff-Regeln

| Regelgruppe | Findet | Begründung |
|---|---|---|
| `E`, `F` | Syntaxfehler, ungenutzte Importe und Variablen | offensichtliche Fehler früh finden |
| `I` | unsortierte Importe | einheitliches Bild, weniger Merge-Konflikte |
| `B` | typische Fehlerquellen (z. B. veränderliche Standardwerte) | echte Bugs |
| `UP` | veraltete Schreibweisen | einheitlich modernes Python 3.12 |
| `N` | Verstöße gegen Namenskonventionen | Lesbarkeit |
| `D100`–`D103`, `D107` | fehlende Docstrings | PR-13 |
| `SIM`, `C4` | unnötig umständlicher Code (verschachtelte `if`, überflüssige Comprehensions) | kürzer und leichter zu lesen |
| `C90` | Funktionen mit mehr als 12 Verzweigungen (zyklomatische Komplexität nach McCabe) | lange Funktionen werden in benannte Teilschritte zerlegt |

Bewusste Ausnahmen: `B008` (FastAPI-`Depends` in Standardwerten ist so vorgesehen) und `SIM905` (die
Stoppwortliste der Wissenssuche bleibt als mehrzeiliger Text lesbarer). Die Komplexitätsgrenze liegt bei
12 statt dem üblichen Wert 10: Zwei Prüffunktionen für Eingaben (Telefonnummer, Terminanfrage) sind eine
lineare Folge einzelner Prüfungen und blieben in Teilfunktionen schlechter lesbar.

## 4. Frontend (TypeScript, Next.js, React)

| Regel | Begründung |
|---|---|
| **Seiten in `app/`, Bausteine in `components/<bereich>/`, Hilfsfunktionen in `lib/`** | Man findet Code dort, wo man ihn fachlich erwartet. |
| **Wiederverwendbare UI aus `components/ui/`** (Button, Card, Modal, Badge …) | Einheitliches Aussehen; Barrierefreiheit (z. B. `role="dialog"`) nur an einer Stelle pflegen. |
| **Alle API-Aufrufe über `lib/api.ts` (`apiFetch`) bzw. den Hook `hooks/useApi.ts`** | Anmeldung, Fehlermeldungen und Abmeldung bei abgelaufenem Token an einer Stelle. |
| **Typen für alle API-Daten in `lib/types.ts`**, kein `any` | Passt das Backend nicht mehr zum Frontend, meldet `tsc` den Fehler. |
| **Statusnamen und -farben aus `lib/labels.ts`** | Gleiche Begriffe auf allen Seiten. |
| **Komponenten in `PascalCase`, Hooks mit `use…`, Dateien wie die Komponente** | Konvention von React; Voraussetzung für die Hooks-Regeln von ESLint. |
| **Farben nur über Design-Tokens** (`ink-*` Graphit, `rust-*` Sand-Akzent, ADR-20; `chart-*`, `status-*` in `globals.css`) | Einheitliche Gestaltung; Änderungen an einer Stelle. |
| **Barrierefreiheit:** Beschriftungen für Eingaben (`<label>`/`aria-label`), Buttons mit Text oder `aria-label`, Status nie nur über Farbe | Bedienbar mit Tastatur und Screenreader; die Browser-Tests suchen Elemente über diese Namen. |
| **Dateikommentar** `/** … */` am Anfang und **ein Kommentar an jeder exportierten Funktion, Komponente und Klasse** (Ausnahme: Symbole in `components/ui/icons.tsx`) | PR-13; erleichtert neuen Teammitgliedern den Einstieg. Geprüft durch ESLint (`jsdoc/require-jsdoc`). |

## 5. Git

| Regel | Begründung |
|---|---|
| Commit-Nachricht: kurze Zusammenfassung in der ersten Zeile, Details darunter | Historie bleibt lesbar (`git log --oneline`). |
| Jedes Teammitglied committet mit **eigenem Account** | Nachvollziehbar, wer was beigetragen hat (PR-20, PR-21). |
| Vor dem Push: Lint und Tests lokal grün | CI soll bestätigen, nicht Fehler finden. |
| Keine `.env`, Datenbankdateien, Passwortdateien oder Build-Ordner committen | Sicherheit; geregelt in `.gitignore`. |

## 6. Prüfung vor jedem Push (Kurzfassung)

```powershell
# Backend
cd backend
.\.venv\Scripts\ruff check .
.\.venv\Scripts\ruff format --check .
.\.venv\Scripts\python -m pytest

# Frontend
cd ..\frontend
npm run lint
npm run typecheck
npm run format:check
npm test
```
