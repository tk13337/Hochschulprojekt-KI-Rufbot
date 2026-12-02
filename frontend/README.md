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

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Produktions-Build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm test` | Unit- und Komponententests (Vitest) |

## Struktur

| Ordner | Inhalt |
|---|---|
| `app/` | Seiten: `/` (Sprachdemo), `/login`, `/dashboard/*` |
| `components/ui/` | Wiederverwendbare UI-Bausteine |
| `components/voice/` | Web-Sprachdemo (ElevenLabs React SDK) |
| `components/calendar/` | Kalenderansicht |
| `hooks/` | Datenlade-Hook |
| `lib/` | API-Client, Typen, Formatierung, Status-Labels |
| `tests/` | Vitest-Tests |
