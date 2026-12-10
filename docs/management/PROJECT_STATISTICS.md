# Projektstatistik (aus Git)

_Automatisch erzeugt mit `scripts/git_stats.py` am 10.12.2026. Nicht von Hand bearbeiten._

**Zeitraum:** 2026-12-02 bis 2026-12-09 (8 Tage) · **Commits:** 22 · **Aktive Tage:** 3 · **Hinzugefügte Zeilen:** 22697

Generierte Dateien (`package-lock.json`, Bilder) sind nicht mitgezählt.

## Beiträge je Person

| Person (Git-Name) | Commits | Anteil Commits | + Zeilen | − Zeilen | Anteil Zeilen |
|---|---|---|---|---|---|
| tk13337 | 22 | 100 % | 22697 | 1860 | 100 % |

## Verlauf je Tag und Codezuwachs

| Datum | Commits | + Zeilen | − Zeilen | Umfang danach (Zeilen gesamt) |
|---|---|---|---|---|
| 2026-12-02 | 9 | 9488 | 81 | 9407 |
| 2026-12-08 | 6 | 2628 | 185 | 11850 |
| 2026-12-09 | 7 | 10581 | 1594 | 20837 |

## Commit-Frequenz

| Kennzahl | Wert |
|---|---|
| Commits gesamt | 22 |
| Tage mit Commits | 3 von 8 |
| Commits je aktivem Tag (Durchschnitt) | 7.3 |
| Meiste Commits an einem Tag | 9 |
| Längste Pause zwischen zwei Commit-Tagen | 6 Tage |

## Bereiche

| Bereich | + Zeilen | − Zeilen | geändert von tk13337 |
|---|---|---|---|
| Tests | 3975 | 83 | 4058 |
| Dokumentation | 948 | 17 | 965 |
| Backend | 6251 | 188 | 6439 |
| Frontend | 10587 | 1510 | 12097 |
| Sprach-KI-Konfiguration | 637 | 42 | 679 |
| Infrastruktur/CI | 188 | 5 | 193 |
| Sonstiges | 111 | 15 | 126 |

## Art der Commits (aus der Nachricht abgeleitet)

| Art | Commits |
|---|---|
| Funktion | 11 |
| Fehlerbehebung | 4 |
| Test | 3 |
| Deployment | 3 |
| Dokumentation | 1 |

## Hauptbeitragende je Datei (20 meistgeänderte Dateien)

| Datei | geänderte Zeilen | Hauptbeitragende/r |
|---|---|---|
| `frontend/components/site/SiteSections.tsx` | 591 | tk13337 |
| `frontend/app/dashboard/layout.tsx` | 551 | tk13337 |
| `frontend/app/dashboard/termine/page.tsx` | 538 | tk13337 |
| `frontend/components/voice/VoiceDemo.tsx` | 475 | tk13337 |
| `frontend/app/dashboard/einstellungen/page.tsx` | 474 | tk13337 |
| `frontend/app/dashboard/page.tsx` | 473 | tk13337 |
| `backend/app/voice/tools.py` | 470 | tk13337 |
| `frontend/components/charts/BarCharts.tsx` | 434 | tk13337 |
| `frontend/app/dashboard/tagesplan/page.tsx` | 434 | tk13337 |
| `frontend/app/dashboard/statistik/page.tsx` | 433 | tk13337 |
| `frontend/e2e/customer-journey.spec.ts` | 429 | tk13337 |
| `frontend/components/ui/index.tsx` | 421 | tk13337 |
| `frontend/components/site/illustrations.tsx` | 407 | tk13337 |
| `backend/app/seed.py` | 384 | tk13337 |
| `frontend/components/live/LiveAlerts.tsx` | 370 | tk13337 |
| `frontend/components/settings/UserManagement.tsx` | 362 | tk13337 |
| `frontend/lib/types.ts` | 339 | tk13337 |
| `frontend/components/site/SiteShell.tsx` | 337 | tk13337 |
| `frontend/components/search/GlobalSearch.tsx` | 326 | tk13337 |
| `frontend/app/dashboard/gespraeche/page.tsx` | 325 | tk13337 |

## Alle Commits

| Datum | Commit | Person | Nachricht |
|---|---|---|---|
| 2026-12-09 | `b8f502b` | tk13337 | Fix CI: tests use company time zone, generate Next.js route types before tsc |
| 2026-12-09 | `cb3a9b2` | tk13337 | Docs and code standards: README, coding guidelines, docstrings, CI |
| 2026-12-09 | `0a2c313` | tk13337 | Search, customer history, activity log, live alerts, daily plan |
| 2026-12-09 | `ef506cd` | tk13337 | Statistics, reminder e-mails, user management, CSV export, dashboard redesign |
| 2026-12-09 | `dcc2a02` | tk13337 | Remove demo labels from website and dashboard; staff login in site header |
| 2026-12-09 | `2ed0491` | tk13337 | Stage 1 for v1.0: privacy, retention, security hardening, end-to-end tests |
| 2026-12-09 | `c2fa055` | tk13337 | Customer self-service, richer knowledge base, new website and dashboard design |
| 2026-12-08 | `5c220a1` | tk13337 | Activate real e-mail notifications via Brevo; isolate tests from real services |
| 2026-12-08 | `80474d4` | tk13337 | Notify customers about appointment decisions (e-mail via Brevo, status page) |
| 2026-12-08 | `68f5680` | tk13337 | Add public company website with floating call button |
| 2026-12-08 | `1d738ce` | tk13337 | Let the agent end the call itself after saying goodbye (end_call) |
| 2026-12-08 | `78abc36` | tk13337 | Explain voice disconnects instead of silently hanging up (DEF-013) |
| 2026-12-08 | `5948ab2` | tk13337 | Fix crash when ending a voice conversation (DEF-012) |
| 2026-12-02 | `0d58162` | tk13337 | Deploy online: Vercel frontend + backend with Neon PostgreSQL |
| 2026-12-02 | `6f24977` | tk13337 | init_remote_db: derive direct Neon connection from pooled string, UTF-8 BOM for PowerShell 5.1 |
| 2026-12-02 | `8cbd7a6` | tk13337 | Prepare online deployment on Vercel with Neon PostgreSQL |
| 2026-12-02 | `8700849` | tk13337 | Fix defects from first real voice test (MT-VOICE-01) |
| 2026-12-02 | `be5d899` | tk13337 | Deploy ElevenLabs agent and fix two integration defects |
| 2026-12-02 | `b394181` | tk13337 | Add frontend dashboard and ElevenLabs web voice demo |
| 2026-12-02 | `b404ca0` | tk13337 | Implement ElevenLabs voice agent integration (backend + agent config) |
| 2026-12-02 | `8851f32` | tk13337 | Add backend: data model, REST API, agent tools, seed data and tests |
| 2026-12-02 | `0f791ee` | tk13337 | Initial project setup: requirements analysis, gitignore, env template |
