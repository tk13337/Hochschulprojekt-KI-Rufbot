# Frontend – KI-Rufbot

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.

## Start (Entwicklung)

```powershell
npm install
npm run dev
```

Öffnet http://localhost:3000. Das Backend muss unter http://localhost:8000 laufen
(anderer Ort: Umgebungsvariable `NEXT_PUBLIC_API_URL` in `frontend/.env.local`).

## Skripte

| Befehl              | Zweck                                                                                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`       | Entwicklungsserver                                                                                                                                                                                                     |
| `npm run build`     | Produktions-Build                                                                                                                                                                                                      |
| `npm run lint`      | ESLint                                                                                                                                                                                                                 |
| `npm run typecheck` | TypeScript-Prüfung                                                                                                                                                                                                     |
| `npm test`          | Unit- und Komponententests (Vitest)                                                                                                                                                                                    |
| `npm run e2e`       | End-to-End-Tests (Playwright, Microsoft Edge): startet eigenes Backend mit frischer Testdatenbank auf Port 8100 und Frontend auf Port 3100 – lokale Daten bleiben unberührt, es werden keine echten E-Mails verschickt |

## Struktur

| Ordner                  | Inhalt                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `app/(site)/`           | Öffentliche Webseite: Start mit Sprach-KI, Leistungen, FAQ, Termin-Statusseite, Kontakt, Impressum, Datenschutz                 |
| `app/login/`            | Anmeldung für Mitarbeitende                                                                                                     |
| `app/dashboard/*`       | Dashboard: Übersicht, Gespräche, Termine, Rückrufe, Kalender, Tagesplan, Statistik, Kundenhistorie, Wissensbasis, Einstellungen |
| `components/ui/`        | Wiederverwendbare UI-Bausteine (Button, Card, Modal, Badge, Icons …)                                                            |
| `components/<bereich>/` | Bausteine je Fachbereich: `voice`, `calendar`, `charts`, `search`, `activity`, `live`, `settings`, `site` …                     |
| `hooks/`                | Datenlade-Hook mit Live-Aktualisierung                                                                                          |
| `lib/`                  | API-Client, Typen, Formatierung, Status-Labels, Links                                                                           |
| `tests/`                | Vitest-Tests (Unit, Komponenten)                                                                                                |
| `e2e/`                  | Browser-Tests (Playwright)                                                                                                      |

Coding-Standards: siehe [../docs/CODING_GUIDELINES.md](../docs/CODING_GUIDELINES.md).
