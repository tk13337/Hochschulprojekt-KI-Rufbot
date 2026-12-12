# Fehlerprotokoll (Defect Log)

Alle Fehler, die bei Tests, Reviews und Nutzung gefunden wurden: Reproduktion, Ursache, Behebung und
erneuter Test. Gruppiert nach dem Anlass, bei dem sie gefunden wurden.

# Fehler aus dem ersten automatisierten Testlauf (02.12.2026)

Diese Fehler wurden durch **tatsächlich ausgeführte** automatisierte Tests gefunden.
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

---

# Fehler aus manuellen Frontend-Tests (02.12.2026, Browser, lokale Entwicklungsumgebung)

## DEF-005 – Dashboard-Layout blendet Unterseiten bis zur Login-Prüfung aus

| Feld | Inhalt |
|---|---|
| Gefunden durch | Manuelle Prüfung im Browser, Next.js-Entwickler-Overlay („1 Issue“) |
| Schweregrad | Niedrig (nur im Entwicklungsmodus sichtbar, aber Verstoß gegen eine Next.js-16-Vorgabe) |
| Schritte | Anmelden, `/dashboard` öffnen, Browser-Konsole ansehen |
| Erwartet | Keine Fehler |
| Tatsächlich | `Could not validate that a segment in your UI has instant navigation … Dropped segment: app/dashboard/page.tsx` |
| Ursache | Das Layout gab bis zur Benutzerprüfung nur „Anmeldung wird geprüft …“ statt `{children}` zurück. |
| Verbesserung | Das Layout rendert `{children}` immer; die Umleitung zum Login erfolgt im Effekt. Der Zugriffsschutz bleibt im Backend (401 ohne Token). |
| Erneuter Test | Bestanden (Overlay ohne Issue) |

## DEF-006 – Liste freier Zeitfenster aktualisiert sich nach der Auswahl nicht

| Feld | Inhalt |
|---|---|
| Gefunden durch | Manueller Ablauftest: Terminanfrage → Zeitfenster wählen |
| Schweregrad | Mittel – das gerade reservierte Fenster wurde weiter als „frei“ angezeigt |
| Schritte | Terminanfrage öffnen, Zeitfenster anklicken |
| Erwartet | Das gewählte Fenster verschwindet aus der Liste |
| Tatsächlich | Das Fenster blieb sichtbar (eine echte Doppelbuchung hätte das Backend trotzdem mit 409 abgelehnt) |
| Ursache | Die Auswahlkomponente lädt die Verfügbarkeit nur beim ersten Anzeigen. |
| Verbesserung | Die Komponente wird bei geändertem Zeitfenster neu aufgebaut (`key`). |
| Erneuter Test | Bestanden |

## DEF-007 – Kalender: „heute“ würde beim Build festgeschrieben

| Feld | Inhalt |
|---|---|
| Gefunden durch | Manuelle Prüfung, Browser-Konsole |
| Schweregrad | Mittel – in der gehosteten Version hätte der Kalender ggf. mit dem Build-Datum gestartet |
| Tatsächlich | `Next.js encountered the unstable value new Date() in a Client Component` |
| Ursache | `new Date()` beim Rendern einer vorab gerenderten Seite |
| Verbesserung | Kalenderansicht in eine eigene Client-Komponente ausgelagert und in `<Suspense>` eingebettet (offizielle Next.js-Empfehlung) |
| Erneuter Test | Bestanden (keine Meldung, korrekte Woche angezeigt) |

---

# Fehler bei der Einrichtung der echten ElevenLabs-Anbindung (02.12.2026)

## DEF-008 – ElevenLabs lehnt 4 von 6 Tools ab (HTTP 422)

| Feld | Inhalt |
|---|---|
| Gefunden durch | Integrationstest: Anlegen der Tools über die ElevenLabs-CLI (`agents tools create`) |
| Schweregrad | Hoch – ohne diese Tools kann der Bot weder Termine noch Rückrufe speichern |
| Tatsächlich | `422 – Must set one of: description, dynamic_variable, is_system_provided, constant_value, or is_omitted` |
| Ursache | Einige Parameter (z. B. `name`, `customer_name`, `appointment_id`) hatten im JSON-Schema keine `description`. ElevenLabs verlangt sie für jeden Parameter. |
| Verbesserung | Beschreibungen in `backend/app/voice/tools.py` ergänzt (gemeinsame Quelle), Konfiguration neu erzeugt. Neuer Test CT-TOOL-07 verhindert Wiederholung. |
| Erneuter Test | Bestanden – alle 6 Tools angelegt (IDs in `voice-agent/agents.json`) |

## DEF-009 – Gesprächsstart liefert HTTP 500 („no such table: conversations“)

| Feld | Inhalt |
|---|---|
| Gefunden durch | End-to-End-Test `POST /api/voice/session` gegen den laufenden Server mit echter `.env` |
| Schweregrad | Hoch – Sprachdemo unbenutzbar, sobald eine `.env` aus der Vorlage verwendet wird |
| Tatsächlich | 500 Internal Server Error, Log: `sqlite3.OperationalError: no such table: conversations` |
| Ursache | `.env.example` enthielt `DATABASE_URL=sqlite:///./rufbot.db` (relativer Pfad). Je nach Startordner wurde eine neue, leere Datenbank angelegt statt `backend/rufbot.db` zu verwenden. |
| Verbesserung | Zeile in `.env.example` auskommentiert; ohne Angabe gilt der feste Standardpfad `backend/rufbot.db`. Leere Fehl-Datenbank entfernt. |
| Erneuter Test | Bestanden – Gespräch angelegt, echtes ElevenLabs-Token erhalten, Tool-Aufruf und Beenden erfolgreich |

---

# Fehler aus dem ersten echten Sprachgespräch (MT-VOICE-01, 02.12.2026)

## DEF-010 – Gesprächsende wird nicht an das Backend gemeldet

| Feld | Inhalt |
|---|---|
| Gefunden durch | MT-VOICE-01, Auswertung Server-Log und Datenbank |
| Schweregrad | Mittel – Gespräche bleiben ohne Endzeit bzw. dauerhaft „laufend“ (abgebrochener Start #4) |
| Tatsächlich | Kein `POST /api/voice/session/end` im Log; Gespräch #5 ohne `ended_at`, Gespräch #4 dauerhaft „laufend“ |
| Ursache | Das Ende wurde nur im `onDisconnect`-Callback des SDK gemeldet. Wird die Seite geschlossen/neu geladen oder bricht die Verbindung vor dem Aufbau ab, erfolgt keine Meldung. |
| Verbesserung | (1) Frontend meldet das Ende zusätzlich beim Klick auf „Gespräch beenden“ und beim Schließen der Seite (`pagehide`, `fetch` mit `keepalive`), genau einmal. (2) `save_conversation_summary` setzt die Endzeit als Rückfallebene. (3) Backend schließt Gespräche, die länger als 15 Min. „laufend“ sind, automatisch (Status „offen“, Hinweis in der Zusammenfassung). |
| Erneuter Test | Automatisiert bestanden (AT-09, AT-10, FE-CT-06). Echter Sprachtest: MT-VOICE-02 offen. |

## DEF-011 – Bot markiert Gespräch als „erledigt“, obwohl Rückruf und Termin offen sind

| Feld | Inhalt |
|---|---|
| Gefunden durch | MT-VOICE-01 |
| Schweregrad | Hoch – das Gespräch verschwindet aus dem Blick der Mitarbeiter, obwohl Arbeit ansteht |
| Tatsächlich | Status `erledigt` bei offenem Rückrufwunsch und offener Terminanfrage |
| Ursache | Das Sprachmodell hat `resolved=true` gesetzt; das Backend hat diese Angabe ungeprüft übernommen. |
| Verbesserung | Fachregel im Backend: Hat ein Gespräch Termin- oder Rückrufanfragen, bleibt es „offen“ – unabhängig von der Angabe des Modells. Zusätzlich Prompt präzisiert (Zusammenfassung muss alle Anfragen nennen; `resolved` nur ohne Folgeaufgaben). |
| Erneuter Test | Automatisiert bestanden (AT-09). Echter Sprachtest: MT-VOICE-02 offen. |

---

# Fehler aus Nutzerrückmeldung zur Online-Version (08.12.2026)

## DEF-012 – „Gespräch beenden“ lässt die Seite abstürzen

| Feld | Inhalt |
|---|---|
| Gefunden durch | Rückmeldung des Teams nach Tests auf https://ki-rufbot.vercel.app („immer wenn wir ein Gespräch beenden wollen, kommt ein Fehler und die Seite ist nicht mehr ladbar“) |
| Schweregrad | **Hoch** – jede Demo endet mit einer Fehlerseite |
| Schritte zur Reproduktion | Sprachgespräch starten, „Gespräch beenden“ klicken |
| Erwartet | Gespräch endet, Seite bleibt bedienbar, Gesprächsende wird gemeldet |
| Tatsächlich | Seite stürzt ab („Application error“). Backend erhielt das Ende trotzdem (Gespräche #4 und #5 der Online-Datenbank haben eine Endzeit). |
| Ursache | Ein `useEffect` sendete den Datums-Kontext per `sendContextualUpdate`, sobald sich das SDK-Objekt änderte. Nach `endSession()` verwirft das SDK die Verbindung sofort; der Effekt lief erneut und das SDK warf `No active conversation. Call startSession() first.` (geprüft im SDK-Quelltext). Ein unbehandelter Fehler in einem Effekt bringt die ganze React-Seite zum Absturz. **Zweiter Fehler derselben Ursache:** Der Kontext wurde bei jedem Rendering (z. B. Wechsel „Bot spricht“/„Bot hört zu“) erneut an den Bot gesendet. |
| Nachstellung | Regressionstests FE-CT-07 und FE-CT-08 mit einem Mock, der das SDK-Verhalten nachbildet. **Vor der Korrektur: beide fehlgeschlagen** (`Error: No active conversation…` bzw. Kontext 2× gesendet). |
| Verbesserung | (1) Kontext wird genau einmal pro Gespräch gesendet, abgesichert mit `try/catch`. (2) „Gespräch beenden“ schließt zuerst den eigenen Zustand ab, SDK-Fehler beim Beenden werden abgefangen. (3) Die Trennmeldung des SDK beendet nur das Gespräch, zu dem sie gehört. (4) Neue Fehlerseite `app/error.tsx`: unerwartete Fehler zeigen eine verständliche Meldung mit „Erneut versuchen“ statt einer leeren Seite. |
| Erneuter Test | Automatisiert bestanden (FE-CT-07, FE-CT-08; 22/22 Frontend-Tests). Echter Sprachtest online: durch das Team (MT-VOICE-03). |

## DEF-013 – Bot „legt sofort auf“, ohne Erklärung

| Feld | Inhalt |
|---|---|
| Gefunden durch | Rückmeldung des Teams (08.12.2026): „Jetzt legt er direkt auf, nachdem wir auf ‚Jetzt mit unserem Rufbot sprechen‘ drücken.“ |
| Schweregrad | Hoch für die Demo; Ursache extern |
| Analyse | ElevenLabs-Gesprächsverlauf per API: die letzten 4 Versuche mit Status `failed`, Fehler `code 3000 – "The AI agent you are trying to reach is not available."` (`call_initialization_error`). Direkter Verbindungstest zum Agenten **ohne** unsere Web-App: gleicher Fehler. Agent existiert, Token-Abruf funktioniert, kein Agent-Limit aktiv. Konto im Free-Tarif mit **181 verbleibenden Credits** (Angabe des Teams). |
| Ursache | **Extern:** sehr wahrscheinlich nicht ausreichendes Gesprächsguthaben bei ElevenLabs (zeitlicher Zusammenhang; keine ausdrückliche Bestätigung durch ElevenLabs). **Eigener Mangel:** Die Web-App zeigte den Grund nicht an; bei Ablehnung schon während des Verbindungsaufbaus wäre die Seite zudem auf „Verbindung wird aufgebaut …“ stehen geblieben. |
| Verbesserung | Trennungsgrund des SDK wird ausgewertet (`lib/voice.ts`): Code 3000 → verständlicher Hinweis „Sprach-KI gerade nicht verfügbar … häufig Guthaben aufgebraucht“; sonstige Fehler mit Grund. Abbruch während des Aufbaus setzt die Seite wieder in den Startzustand und schließt das Gespräch im Backend ab. |
| Erneuter Test | Automatisiert bestanden: FE-UT-VOICE-01 bis -04, FE-CT-09 (27/27 Frontend-Tests). Echtes Gespräch: erst nach Aufladen des ElevenLabs-Guthabens möglich. |

## DEF-014 – Seed-Skript legt zweites Admin-Konto ohne E-Mail an und überschreibt Zugangsdaten

| Feld | Inhalt |
|---|---|
| Gefunden durch | Ausgabe von `scripts/init_remote_db.ps1` beim Migrieren der Online-Datenbank (08.12.2026): „Admin-Konto angelegt“, obwohl bereits eines existierte |
| Schweregrad | Hoch – Zugangsdaten des Online-Admins gingen verloren |
| Tatsächlich | In der Online-Datenbank entstand ein zweites Admin-Konto mit leerer E-Mail (ID 2, kein Login möglich); `backend/.online_admin_password.txt` wurde mit dessen Passwort überschrieben |
| Ursache | `ADMIN_EMAIL` war in der lokalen `.env` leer. Das Seed-Skript übernahm den leeren Wert ungeprüft und schrieb die Zugangsdatei ohne Sicherung neu. |
| Verbesserung | (1) Leere `ADMIN_EMAIL` fällt auf `admin@nordwerk-demo.test` zurück; ungültige Adressen brechen das Seeding ab. (2) Eine vorhandene Zugangsdatei wird nie überschrieben, sondern mit Zeitstempel gesichert; Sicherungen sind per `.gitignore` ausgeschlossen. (3) Datenreparatur: fehlerhaftes Konto entfernt, Admin-Passwort neu gesetzt und in der Zugangsdatei hinterlegt. |
| Erneuter Test | Automatisiert bestanden (UT-SEED-01 bis -03; 137/137 Backend-Tests). Online-Datenbank: genau ein Admin-Konto. |

## DEF-015 – Automatisierte Tests verschickten echte E-Mails über Brevo

| Feld | Inhalt |
|---|---|
| Gefunden durch | Testlauf nach Eintragen des Brevo-Keys in die lokale `.env` (08.12.2026): Test CT-NOTIF-03 erwartete Status „simuliert“, erhielt „gesendet“ |
| Schweregrad | Hoch – Tests dürfen keine echten Dienste nutzen (Kosten, Kontingent, Datenschutz) |
| Tatsächlich | Laut Brevo-Statistik 2 Versandversuche an die Testadresse `kunde@beispiel.test` (reservierte Domain `.test`, nicht zustellbar – 1 Soft Bounce). Keine echte Person betroffen. |
| Ursache | Die Testkonfiguration (`tests/conftest.py`) leerte nur den OpenAI-Key. Die übrigen Zugangsdaten aus der lokalen `.env` (Brevo, ElevenLabs) waren in den Tests aktiv. |
| Verbesserung | `conftest.py` leert jetzt **alle** externen Zugangsdaten vor dem Start (Brevo, ElevenLabs, OpenAI, Online-DB). Neuer Test UT-ISO-01 prüft, dass die Tests keine Schlüssel sehen und nur Demo-/Mock-Anbieter nutzen. |
| Erneuter Test | Bestanden (138/138 Backend-Tests, UT-ISO-01) |

# Fehler aus Nutzerrückmeldung und Weiterentwicklung (09.12.2026)

## DEF-016 – Neue Mitarbeiter- und Admin-Konten ließen sich nicht zuverlässig anlegen

| Feld | Inhalt |
|---|---|
| Gefunden durch | Rückmeldung des Teams (09.12.2026): „die Neuregistrierung für Mitarbeiter und Admins funktioniert nicht richtig“ |
| Schweregrad | **Hoch** – Teammitglieder konnten kein eigenes Konto bekommen |
| Schritte zur Reproduktion | Einstellungen → Benutzer → E-Mail und Passwort eingeben → Anlegen → mit dem neuen Konto anmelden |
| Analyse | Mit einem frischen Testbrowser (Playwright) **nicht nachstellbar**: Anlegen und Anmelden funktionierten, die Schnittstelle `POST /api/auth/users` arbeitete korrekt. |
| Ursache (wahrscheinlich) | Das Formular hatte ein E-Mail- und ein Passwortfeld **ohne Beschriftung**. Browser füllen solche Felder mit der gespeicherten Admin-Anmeldung aus → Konto mit eigener Adresse („bereits registriert“) oder mit unbekanntem Passwort. Fehlermeldungen standen klein am Seitenende, bei Erfolg gab es keine Rückmeldung. |
| Verbesserung | Eigener Dialog „Neuer Benutzer“ mit beschrifteten Feldern und `autocomplete="off"`/`"new-password"`; Passwort zweimal eingeben, „Passwort anzeigen“; deutliche Erfolgs- und Fehlermeldung. Zusätzlich: Rolle in der Liste umstellen, Passwort zurücksetzen, eigenes Passwort ändern; der letzte aktive Admin kann sich nicht selbst entmachten oder löschen. |
| Erneuter Test | Bestanden: E2E-06 (Admin legt Mitarbeiterin und Admin an, beide melden sich an), E2E-07 (eigenes Passwort ändern), USR-01 bis USR-07 (Backend). |

## DEF-017 – CSV-Export kam ohne Dateinamen mit Datum an

| Feld | Inhalt |
|---|---|
| Gefunden durch | Browser-Test E2E-08 bei der Entwicklung des Exports |
| Schweregrad | Niedrig – Download funktionierte, Datei hieß aber nur „terminanfragen.csv“ (ohne Datum) |
| Erwartet | `terminanfragen-2026-12-09.csv` (Name aus dem Header `Content-Disposition`) |
| Ursache | Frontend und Backend liegen auf verschiedenen Domains. Der Browser gibt Header bei solchen Anfragen nur frei, wenn das Backend sie per CORS ausdrücklich erlaubt. `Content-Disposition` war nicht freigegeben. |
| Verbesserung | `expose_headers=["Content-Disposition"]` in der CORS-Konfiguration (`backend/app/main.py`). |
| Erneuter Test | Bestanden: E2E-08 lokal; online per Preflight-Anfrage geprüft. |

## DEF-018 – Dashboard auf dem Handy breiter als der Bildschirm

| Feld | Inhalt |
|---|---|
| Gefunden durch | Browser-Test E2E-09 (Handy-Ansicht 390 × 844) mit Prüfung „kein seitliches Scrollen“ |
| Schweregrad | Mittel – Übersicht und Statistik auf dem Handy nur mit seitlichem Scrollen lesbar |
| Ursache | Die Raster der Übersicht hatten keine feste Spaltenzahl für kleine Bildschirme. Die automatisch erzeugte Spalte wuchs mit dem längsten Inhalt (lange Titel bei „Aktuelle Aktivitäten“). In der Statistik standen die Kacheln zu zweit nebeneinander, „100 %“ brach um. |
| Verbesserung | Raster mit `grid-cols-1` als Grundeinstellung; Status steht auf dem Handy unter dem Titel; Statistik-Kacheln einspaltig, Prozentwerte ohne Umbruch. |
| Erneuter Test | Bestanden: E2E-09 prüft Übersicht, Menü, Rückrufe und Statistik auf seitliches Scrollen; Screenshots gesichtet. |

## DEF-019 – Browser-Tests scheiterten an der Login-Bremse

| Feld | Inhalt |
|---|---|
| Gefunden durch | Lauf der Browser-Tests nach Ergänzung von E2E-06 und E2E-07 |
| Schweregrad | Niedrig – nur Testumgebung |
| Tatsächlich | Spätere Tests erhielten bei der Anmeldung HTTP 429 („zu viele Versuche“) |
| Ursache | Die Bremse gegen Passwort-Raten (10 Anmeldungen je 10 Minuten und IP) galt auch für die Testumgebung; alle Tests melden sich von `localhost` an. |
| Verbesserung | Grenze über `LOGIN_RATE_LIMIT` einstellbar (Standard weiterhin 10); nur das Test-Backend (`frontend/e2e/start-backend.mjs`) setzt 1000. Die Bremse selbst bleibt durch Backend-Tests abgedeckt. |
| Erneuter Test | Bestanden: alle Browser-Tests laufen in einem Durchgang. |

## DEF-020 – Warnung im Server-Log beim Speichern der Öffnungszeiten

| Feld | Inhalt |
|---|---|
| Gefunden durch | Durchsicht der Server-Ausgabe während der Browser-Tests |
| Schweregrad | Niedrig – keine falschen Daten, aber Warnung bei jedem Abruf |
| Ursache | Der Prüfer für Öffnungszeiten (`backend/app/schemas/company.py`) gab Listen statt der erwarteten Tupel zurück; Pydantic meldete deshalb eine Serialisierungswarnung. |
| Verbesserung | Prüfer gibt Tupel `(von, bis)` zurück. |
| Erneuter Test | Bestanden: keine Warnung mehr im Log, Backend-Tests grün. |

## DEF-021 – Verlauf: Vorschlag eines Zeitfensters ohne Endzeit führte zu Serverfehler

| Feld | Inhalt |
|---|---|
| Gefunden durch | Bestehender Backend-Test `test_confirm_flow` während der Entwicklung des Verlaufs (noch vor Auslieferung) |
| Schweregrad | Hoch (wäre online aufgetreten) – „Zeitfenster vorschlagen“ hätte HTTP 500 geliefert |
| Tatsächlich | `TypeError: unsupported format string passed to NoneType.__format__` |
| Ursache | Der neue Verlaufseintrag formatierte die Endzeit aus der Anfrage. Die Endzeit ist optional und wird erst im Service aus der Standarddauer berechnet. |
| Verbesserung | Der Eintrag verwendet die gespeicherten Zeiten der Terminanfrage nach dem Vorschlag. |
| Erneuter Test | Bestanden: 199/199 Backend-Tests, danach ACT-01 bis ACT-05 ergänzt (204/204). |

## DEF-022 – Fehler im Testcode: Muster für die Adresse prüfte das Falsche (E2E-11)

| Feld | Inhalt |
|---|---|
| Gefunden durch | Fehlschlag von E2E-11, obwohl die Seite die richtige Adresse `…/rueckrufe?open=3` zeigte |
| Schweregrad | Niedrig – Fehler im Test, nicht in der Software |
| Ursache | Im regulären Ausdruck fehlte ein Backslash vor `?`. Dadurch bedeutete `?` „vorheriges Zeichen optional“ statt eines echten Fragezeichens. |
| Verbesserung | Fragezeichen korrekt maskiert (`\?open=`), Adresse mit `$` am Ende verankert. |
| Erneuter Test | Bestanden: 12/12 Browser-Tests. |

## DEF-023 – Tests hingen von der Zeitzone des Rechners ab (erste GitHub-Actions-Prüfung)

| Feld | Inhalt |
|---|---|
| Gefunden durch | Erster Lauf der automatischen Prüfung auf GitHub (09.12.2026): AT-10 fehlgeschlagen, TypeScript-Prüfung fehlgeschlagen; lokal war alles grün |
| Schweregrad | Mittel – Fehler im Testaufbau, nicht in der Software; hätte aber jede Prüfung auf fremden Rechnern rot gemacht |
| Ursache 1 (Backend) | AT-10 erzeugte Testgespräche mit `datetime.now()` (Uhrzeit des Rechners). Die Software rechnet in Firmenzeit (`Europe/Berlin`). Der GitHub-Rechner läuft auf UTC, also eine Stunde zurück – das „frische“ Gespräch galt deshalb als seit 60 Minuten verwaist. Lokal (deutsche Zeit) nicht sichtbar. |
| Ursache 2 (Frontend) | Die Typen `PageProps`/`LayoutProps` erzeugt Next.js erst bei `next dev`/`next build`. Auf einem frischen Rechner fehlten sie bei `tsc`. |
| Verbesserung | Tests nutzen `now_local()` (Firmenzeit), auch `next_weekday` in `conftest.py`. Die Typprüfung erzeugt die Typen vorher: `next typegen && tsc --noEmit`. |
| Erneuter Test | Lokal bestanden (204 Backend-Tests, Typprüfung); auf GitHub: siehe nächster Lauf der Prüfung. |

# Fehler aus Rückmeldung des Teams (12.12.2026)

## DEF-024 – Live-Hinweis meldet alte Vorgänge als „neu“

| Feld | Inhalt |
|---|---|
| Gefunden durch | Rückmeldung des Teams bei der Nutzung des Dashboards (12.12.2026) |
| Schweregrad | Mittel – verwirrende Hinweise; wer ihnen folgt, landet bei längst bekannten Vorgängen |
| Schritte zur Reproduktion | Dashboard geöffnet lassen, dann abgeschlossene Terminanfragen oder Rückrufe löschen. Beim nächsten Abgleich (alle 30 s) erscheint unten rechts z. B. „Neues Gespräch“; „Öffnen“ zeigt ein Gespräch vom 08.12. |
| Erwartetes Verhalten | Hinweise nur für Vorgänge, die nach dem Öffnen des Dashboards eingegangen sind |
| Tatsächliches Verhalten | Ältere Vorgänge werden als neu gemeldet |
| Ursache | Die Hinweise vergleichen die Liste der letzten Aktivitäten (nur die neuesten Einträge) mit dem bisher Gesehenen. Wird ein Eintrag gelöscht, rutscht ein älterer in die Liste nach. Da er dort noch nie stand, galt er als neu. |
| Verbesserung | Neu ist ein Eintrag nur noch, wenn er nicht gesehen wurde **und** später eingegangen ist als der neueste bekannte (`findNewActivity` in `components/live/LiveAlerts.tsx`). |
| Erneuter Test | Bestanden: Unit-Tests FE-UT-LIVE-01..04 (u. a. nachrutschender Eintrag vom 08.12. wird nicht gemeldet); E2E-11 (Live-Hinweis bei neuem Rückrufwunsch) weiterhin grün; 16/16 Browser-Tests. |
