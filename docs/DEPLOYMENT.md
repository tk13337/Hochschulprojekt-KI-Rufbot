# Online-Bereitstellung (Vercel + Neon PostgreSQL)

Die Aufgabenstellung verlangt eine **lauffähige, online gehostete Version** (Kursbeschreibung §4, §6.7).
Dieses Dokument beschreibt, wie sie eingerichtet wird.

## Aktueller Stand (eingerichtet am 02.12.2026)

| Teil | Adresse |
|---|---|
| **Frontend (Demo + Dashboard)** | https://ki-rufbot.vercel.app |
| **Backend (API)** | https://ki-rufbot-backend.vercel.app – Doku: `/docs`, Test: `/api/health` |
| Datenbank | Neon PostgreSQL, Region eu-central-1 (Frankfurt) |
| Backend-Region | Vercel Functions in `fra1` (Frankfurt), festgelegt in `backend/vercel.json` – nah an der Datenbank. Vorher lief das Backend in der Vercel-Standardregion `iad1` (Washington): eine Anfrage mit Datenbankzugriff dauerte etwa 0,93 s, in `fra1` etwa 0,11 s (gemessen 13.12.2026). |
| Vercel-Projekte | `ki-rufbot` (Root `frontend`), `ki-rufbot-backend` (Root `backend`), Account `tk13337` |

Eingerichtet über die Vercel-CLI (`vercel link`, `vercel env add`, `vercel deploy --prod`).
Geprüft: Health-Check, Unternehmensdaten aus Neon, Sprach-KI als eingerichtet gemeldet, CORS nur für die
Frontend-Adresse erlaubt (andere Origins abgelehnt), Startseite lädt im Browser.

**Neu deployen** nach Code-Änderungen (bis die GitHub-Verknüpfung eingerichtet ist):

```powershell
cd backend; npx vercel deploy --prod --yes; cd ..
```

```powershell
cd frontend; npx vercel deploy --prod --yes; cd ..
```

## Architektur online

```
Browser ──► Vercel-Projekt "frontend"  (Next.js, Root Directory: frontend)
   │
   └──────► Vercel-Projekt "backend"   (FastAPI als Vercel Function, Root Directory: backend)
                 │
                 ├──► Neon PostgreSQL  (gepoolte Verbindung, "-pooler")
                 └──► ElevenLabs API   (Gesprächs-Token; API-Key nur hier)
```

## Entscheidungen und Begründung

| Entscheidung | Begründung | Quelle |
|---|---|---|
| Vercel Hobby für Frontend **und** Backend | Kostenlos; Next.js wird nativ unterstützt; FastAPI wird als eine Vercel Function erkannt (`app` in `app/main.py`) | https://vercel.com/docs/frameworks/backend/fastapi |
| Zwei Vercel-Projekte aus einem Repository | Je Projekt eigenes „Root Directory“ (`frontend`, `backend`) | https://vercel.com/docs/monorepos |
| Python 3.13 (`backend/.python-version`) | Vercel unterstützt 3.12–3.14 | https://vercel.com/docs/functions/runtimes/python/python-version |
| Keine `pyproject.toml` im Backend | Abhängigkeiten kommen eindeutig aus `requirements.txt`; Tool-Konfiguration liegt in `ruff.toml` / `pytest.ini` | https://vercel.com/docs/functions/runtimes/python |
| **Neon** PostgreSQL (Free) statt SQLite | Vercel Functions haben kein dauerhaftes Dateisystem; Neon Free ist dauerhaft kostenlos, ohne Kreditkarte, 1 GB | https://neon.com/pricing |
| Neon statt Supabase | Supabase pausiert kostenlose Projekte nach 1 Woche Inaktivität (Risiko zwischen Präsentationen) | https://supabase.com/pricing |
| Laufzeit über **gepoolten** Neon-String, Migrationen über **direkten** String | Empfehlung von Neon für Serverless bzw. Schema-Migrationen | https://neon.com/docs/connect/connection-pooling |
| `NullPool` + `pool_pre_ping` im Backend auf Vercel | Pooling übernimmt der Neon-Pooler; tote Verbindungen nach Neon-Pause werden erkannt | `backend/app/database/session.py` |

Hinweis: Der Vercel-Hobby-Plan ist für nicht-kommerzielle Nutzung gedacht. Für einen echten
Einsatz bei einem Unternehmen wäre ein kostenpflichtiger Plan nötig.

## Schritt für Schritt

### 1. Neon-Datenbank anlegen (Team)
1. Auf https://neon.com registrieren (Free Plan) und ein Projekt anlegen, Region **Europe (Frankfurt)**.
2. Unter **Connect** zwei Verbindungsstrings kopieren:
   - **direkt** (ohne `-pooler` im Hostnamen) → für die einmalige Einrichtung
   - **pooled** (mit `-pooler`) → für Vercel
3. Den **direkten** String in der lokalen `.env` bei `REMOTE_DATABASE_URL=` eintragen und speichern.

### 2. Online-Datenbank einrichten (einmalig, lokal)
```powershell
powershell -ExecutionPolicy Bypass -File scripts\init_remote_db.ps1
```
Legt alle Tabellen an und lädt die NordWerk-Testdaten. Das Admin-Passwort der Online-Version steht danach in
`backend/.online_admin_password.txt` (nicht im Git).

### 3. Vercel-Projekt „backend“ (Team)
1. Auf https://vercel.com mit GitHub anmelden → **Add New → Project** → Repository `Hochschulprojekt-KI-Rufbot` importieren.
2. **Root Directory**: `backend` auswählen. Framework wird als FastAPI/Python erkannt.
3. **Environment Variables** eintragen:

| Name | Wert |
|---|---|
| `ENVIRONMENT` | `production` |
| `DATABASE_URL` | **pooled** Neon-String (mit `-pooler`) |
| `JWT_SECRET` | langer Zufallswert, erzeugen mit `backend\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `VOICE_PROVIDER` | `elevenlabs` |
| `ELEVENLABS_API_KEY` | euer Key (wie in `.env`) |
| `ELEVENLABS_AGENT_ID` | `agent_1401m8vvxyx1e8qv7729msk5grzf` |
| `CORS_ORIGINS` | zunächst leer lassen, nach Schritt 4 die Frontend-Adresse eintragen |
| `BREVO_API_KEY` | Brevo-**API**-Key (beginnt mit `xkeysib-`, nicht der SMTP-Key `xsmtpsib-`) – optional, ohne Key: Demo-Modus |
| `NOTIFY_SENDER_EMAIL` | in Brevo bestätigte Absenderadresse |
| `NOTIFY_SENDER_NAME` | `NordWerk Kfz-Service (Demo)` |

> Brevo sperrt API-Keys standardmäßig für unbekannte IP-Adressen. Da Vercel-Functions wechselnde IPs haben,
> muss die IP-Sperre unter https://app.brevo.com/security/authorised_ips deaktiviert werden (Entscheidung des Kontoinhabers).

4. **Deploy**. Test: `https://<backend-adresse>/api/health` muss `{"status":"ok"}` liefern.

### 4. Vercel-Projekt „frontend“ (Team)
1. Erneut **Add New → Project** → dasselbe Repository, **Root Directory**: `frontend`.
2. Environment Variable `NEXT_PUBLIC_API_URL` = Backend-Adresse aus Schritt 3 (ohne `/` am Ende).
3. **Deploy**.

### 5. Beide verbinden
1. Im Backend-Projekt `CORS_ORIGINS` = Frontend-Adresse (z. B. `https://ki-rufbot.vercel.app`).
2. Backend **Redeploy** (Variablen gelten erst für neue Deployments).

### 6. Prüfen
- Startseite lädt die Öffnungszeiten von NordWerk.
- Login mit den Zugangsdaten aus `backend/.online_admin_password.txt`.
- Sprachdemo: ein kurzes Gespräch führen, danach erscheint es im Dashboard.

## Bekannte Einschränkungen online

- **Kaltstart:** Neon pausiert die Datenbank nach 5 Minuten Inaktivität; die erste Anfrage danach dauert etwas länger.
- **Missbrauchsschutz:** Das Limit für Gesprächsstarts (10 pro Stunde und IP) gilt je Function-Instanz, nicht global.
- **Deployments von Hand:** Ein Push auf `main` startet nur die CI. Online geht eine neue Version erst mit `npx vercel deploy --prod` im Ordner `backend` und danach `frontend` (siehe oben); vorher ggf. `scripts/migrate_remote_db.ps1`.
