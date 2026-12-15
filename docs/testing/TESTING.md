# Testdokumentation

**Projekt:** KI-Rufbot · **Stand:** 10.12.2026
**Autorinnen/Autoren:** _(Team trägt Namen und Anteile in % ein)_
**Bezug:** PR-15 bis PR-19 (Anforderungen aus der Aufgabenstellung), Bewertungskategorie „Testen“

| Dokument | Inhalt |
|---|---|
| **TESTING.md** (dieses Dokument) | Teststrategie, Testebenen, Testfallkatalog mit Eingaben und Erwartungen, Ergebnisse |
| [REVIEW_GUIDELINES.md](REVIEW_GUIDELINES.md) | Checklisten und Ablauf für Reviews und Inspektionen |
| [REVIEW_LOG.md](REVIEW_LOG.md) | Durchgeführte Reviews mit Befunden und Konsequenzen |
| [MANUAL_TEST_LOG.md](MANUAL_TEST_LOG.md) | Manuelle Tests (echte Sprachgespräche, echter E-Mail-Versand) |
| [DEFECT_LOG.md](DEFECT_LOG.md) | Alle gefundenen Fehler mit Reproduktion, Ursache, Behebung, Nachtest |

---

## 1. Teststrategie

| Grundsatz | Umsetzung |
|---|---|
| **Mehrere Ebenen** | Unit → Komponente → Akzeptanz/End-to-End (Testpyramide: viele schnelle Unit-Tests, wenige langsame Browsertests) |
| **Automatisiert und wiederholbar** | Alle automatisierten Tests laufen mit einem Befehl, mit frischer Testdatenbank und festen Testdaten; Ergebnis ist unabhängig von Rechner, Uhrzeit und Reihenfolge |
| **Kontinuierlich** | Bei jedem Push laufen alle Tests in GitHub Actions ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)); ein roter Lauf blockiert nichts automatisch, ist aber für alle sichtbar |
| **Isoliert von echten Diensten** | Tests verschicken keine E-Mails und starten keine Sprach-KI: Zugangsdaten werden in der Testumgebung geleert (UT-ISO-01, siehe DEF-015); externe Dienste werden simuliert |
| **Klares Testorakel** | Jeder Test prüft konkrete Werte (`assert`), z. B. Statuscode 409, Status „vorgeschlagen“, Zeile in der CSV-Datei – keine Sichtprüfung nötig |
| **Fehler werden zu Tests** | Jeder behobene Fehler bekommt einen Regressionstest (z. B. DEF-010 → AT-10, DEF-012 → FE-CT-07/08, DEF-014 → UT-SEED-01..03) |
| **Was sich nicht automatisieren lässt** | Echte Sprachgespräche (Mikrofon, ElevenLabs-Guthaben) und echter E-Mail-Empfang: manuelle Tests in [MANUAL_TEST_LOG.md](MANUAL_TEST_LOG.md); Tests mit realen Personen (Feedback-Protokoll FB-04 bis FB-06) |

### Testebenen und Werkzeuge

| Ebene | Was wird geprüft | Werkzeug | Ort | Anzahl |
|---|---|---|---|---|
| **Unit** (Backend) | Einzelne Regeln ohne Server: Statusautomat, Kalender-Überschneidung, Telefonnummern, Wissenssuche, Routineleistungen, Konfiguration | pytest | `backend/tests/unit/` | 150 |
| **Unit** (Frontend) | Hilfsfunktionen: API-Fehlermeldungen, Formatierung, Status-Labels, Leistungskatalog, Sprach-Fehlertexte | Vitest | `frontend/tests/unit/` | 30 |
| **Komponente** (Backend) | REST-API mit echter (Test-)Datenbank: Endpunkte, Rechte, Validierung, Datenbankzustand | pytest + FastAPI TestClient + SQLite im Speicher | `backend/tests/component/` | 146 |
| **Komponente** (Frontend) | React-Komponenten im simulierten Browser: Dialoge, Statusseite, Sprachwidget, Webseite, Dunkelmodus, Kundenübersicht, KI-Qualität, Markierungen | Vitest + Testing Library + jsdom | `frontend/tests/component/` | 52 |
| **Akzeptanz** (Gesprächsszenarien) | Komplette Gesprächsabläufe mit den Bot-Tools, wie sie die Sprach-KI aufruft | pytest | `backend/tests/acceptance/` | 32 |
| **End-to-End / Akzeptanz** (Browser) | Ganze Abläufe aus Nutzersicht im echten Browser: Webseite, Dashboard, Statusseite | Playwright + Microsoft Edge | `frontend/e2e/` | 16 |
| **Manuell** | Echte Sprachgespräche, echter E-Mail-Versand | Protokoll | `MANUAL_TEST_LOG.md` | 5 |
| | | | **Automatisiert gesamt** | **426** |

Parametrisierte Tests (z. B. alle 30 Kombinationen des Statusautomaten in UT-APPT-02) zählen pytest einzeln.

### Tests ausführen

```powershell
# Backend (im Ordner backend)
.\.venv\Scripts\python -m pytest                        # alle Ebenen
.\.venv\Scripts\python -m pytest tests/unit             # nur Unit
.\.venv\Scripts\python -m pytest --cov=app              # mit Abdeckung

# Frontend (im Ordner frontend)
npm test                                                # Unit + Komponente (Vitest)
npm run e2e                                             # Browser-Tests (eigenes Backend auf Port 8100, Frontend auf 3100)
```

Die Browser-Tests starten selbst ein Backend mit frischer Datenbank und zufälligem Admin-Passwort
(`frontend/e2e/start-backend.mjs`), bauen das Frontend und löschen danach nichts von den lokalen Daten.

---

## 2. Testfallkatalog

Aufbau jeder Zeile: **ID** · **Eingabe / Ablauf** · **Erwartetes Ergebnis (Orakel)**.
Der Code jedes Tests steht in der genannten Datei; die ID steht im Testnamen oder Docstring.

### 2.1 Akzeptanztests – Gesprächsszenarien (`backend/tests/acceptance/`)

| ID | Eingabe / Ablauf | Erwartetes Ergebnis |
|---|---|---|
| AT-01 | Anrufer fragt „Wann habt ihr samstags offen?“ (Tool `search_knowledge`) | Treffer mit „Samstag 8:00 bis 12:00 Uhr“ aus der Wissensbasis; Gespräch dokumentiert |
| AT-02 | „Was kostet bei euch der Klimaservice?“ | Treffer, Ergebnis enthält „99 Euro“ |
| AT-03 | Terminwunsch → `check_availability` → `create_appointment_request` mit gewähltem Fenster | Anfrage im Dashboard mit Status **vorgeschlagen**, nicht bestätigt; Zeitfenster reserviert |
| AT-04 | Rückrufwunsch mit Name, Nummer, Grund | Rückruf mit Status **offen**, Gespräch als Rückrufwunsch kategorisiert |
| AT-05 | Rückruf mit unvollständiger Nummer „0170 12“, danach korrigiert | Erst Fehler `invalid_phone` mit Nachfrage-Hinweis, nichts gespeichert; nach Korrektur gespeichert |
| AT-06 | Frage ohne Antwort in der Wissensbasis | `found=false` und Anweisung, nichts zu erfinden; Rückruf angeboten |
| AT-07 | Kunde will vorgeschlagenen Termin ändern (`reschedule_appointment_request`) | Reservierung verschoben, altes Fenster wieder frei, kein zweiter Kalendereintrag |
| AT-08 | Gewünschtes Fenster ist belegt | Fehler `slot_unavailable` mit Alternativvorschlägen |
| AT-09 | Bot meldet „erledigt“, obwohl ein Rückruf offen ist (DEF-011) | Gespräch bleibt **offen**, Endzeit gesetzt |
| AT-10 | Gespräch ohne gemeldetes Ende, 20 Minuten alt (DEF-010) | Wird automatisch auf **offen** gesetzt mit Hinweis „Verbindung abgebrochen“; 0 Minuten altes Gespräch bleibt **laufend** |
| AT-11 | Reifenwechsel mit freiem Zeitfenster (`test_direct_booking.py`) | Status **bestätigt**, `confirmed=true`, Kalendereintrag bestätigt, Bestätigungsmail, Verlauf „direkt verbindlich gebucht“ |
| AT-12 | Inspektion (nicht freigegeben); Reifenwechsel mit Notiz „Reifen verliert Luft“ | Beide nur **vorgeschlagen**, `confirmed=false` |
| AT-13 | Admin leert die Auswahl der direkt buchbaren Leistungen, dann Ölwechsel | Nur **vorgeschlagen** |
| AT-14 | Direkt gebuchten Reifenwechsel im selben Gespräch verlegen | Neues Fenster bestätigt, altes frei, kein zweiter Kalendereintrag |
| AT-15 | „Ich habe einen Golf, welche Reifengröße brauche ich?“ (`test_tire_sizes.py`) | Eintrag „Reifengrößen VW Golf“ zuerst, mit Hinweis auf Fahrzeugschein |
| AT-15b | „Was kostet ein Reifenwechsel?“ / „Wie lange dauert …?“ | Preis- bzw. Ablaufeintrag weiterhin zuerst |
| AT-16 | Bot meldet „erledigt“ nach reiner Direktbuchung; danach zusätzliche Anfrage | Erst **erledigt**, mit offener Anfrage **offen** |
| AT-17 | „Ich habe einen 3er BMW und will einen Ölwechsel machen. Wie viel Liter Öl braucht mein Motor?“ (`test_oil_quantities.py`) | Eintrag „Ölmenge BMW 3er“ zuerst, kein weiteres Modell; Richtwert-Hinweis und Preis enthalten |
| AT-17b | „Was kostet ein Ölwechsel?“ / „3er BMW Ölwechsel“ | Preis zuerst bzw. Ölmenge 3er zuerst und Preis unter den Treffern |
| AT-18 | „Motorkontrollleuchte gelb, kann ich weiterfahren?“ (`test_advice.py`) | Eintrag „Warnleuchten im Cockpit“ zuerst, mit Hinweis, dass der Bot das Weiterfahren nicht beurteilen kann |
| AT-19 | „Wann muss ich mit meinem Neuwagen zum TÜV?“ | „Hauptuntersuchung: Wann ist sie fällig?“ zuerst (nach drei Jahren) |
| AT-20 | „Wie viel Profil brauchen Winterreifen?“ | Eintrag zu Profil und Winterreifenpflicht zuerst (1,6 mm) |
| AT-21 | „Ich habe einen Golf, verliere ich die Garantie …?“ | „Herstellergarantie bei freier Werkstatt“ zuerst, trotz Modellnennung |
| AT-22 | „Unfall, der andere war schuld. Wer zahlt den Gutachter?“ | „Unfallschaden: Versicherung und Ihre Rechte“ zuerst |
| AT-23 | „Wann muss mein BMW zur Inspektion?“ / „Wann muss ich zur Inspektion?“ | „Wartungsintervall BMW“ zuerst bzw. allgemeine Antwort ohne Marken-Eintrag |
| AT-24 | „Wann muss beim Golf 7 2.0 TDI der Zahnriemen gewechselt werden?“ | „Zahnriemen VW Golf“ zuerst mit „210.000 km“ und Verweis aufs Serviceheft, nur ein Modell-Eintrag |
| AT-25 | „Ich habe einen 3er BMW, hat der eine Steuerkette?“ | „Zahnriemen BMW“ zuerst; sagt offen, wofür die Quelle es belegt und dass die Werkstatt den Rest prüft |
| AT-26 | „Wann muss der Zahnriemen gewechselt werden?“ / „Was kostet ein Zahnriemenwechsel?“ | Allgemeiner Eintrag ohne Modell-Eintrag; kein Preis in Euro (keiner in der Wissensbasis) |
| AT-27 | Ein Anruf: Reifenwechsel direkt gebucht, Inspektion angefragt; danach bestätigt ein Mitarbeiter die Inspektion | Gespräch erst „offen“, nach der Bestätigung von selbst „erledigt“ (US-38) |
| AT-28 | Wie AT-27, danach wünscht der Kunde über die Statusseite einen anderen Termin | Gespräch wieder „offen“ |
| AT-29 | Werkstatt ergänzt „Scheibenwischer wechseln“ mit Suchwort „Wischblätter“; Anrufer bucht „Wischblätter erneuern“; danach Haken entfernt | Erst verbindlich gebucht, ohne Haken nur Anfrage (US-39) |
| PERF-01 | Komplettes Gespräch mit allen 6 Tools, Zeit je HTTP-Aufruf gemessen (`test_response_time.py`, NFR-10) | Jeder Aufruf unter 1 s (gemessen am 10.12.2026: höchstens 29 ms) |

### 2.2 End-to-End-Tests im Browser (`frontend/e2e/customer-journey.spec.ts`)

| ID | Ablauf | Erwartetes Ergebnis |
|---|---|---|
| E2E-01 | Alle Seiten der Webseite aufrufen, Anruffenster öffnen | Seiten erreichbar; Gespräch startet erst nach dem Hinweis, dass eine KI antwortet |
| E2E-02 | Mitarbeiter öffnet Terminanfrage, wählt freies Zeitfenster, schlägt über „Anderen Termin vorschlagen“ ein anderes vor, bestätigt | Terminauswahl wird sichtbar, Zeitfenster ändert sich; Status wechselt „Vorgeschlagen“ → „Bestätigt“ |
| E2E-03 | Kunde ruft Statusseite mit Vorgangsnummer + Telefon auf, wünscht anderen Termin | Status sichtbar; Änderungswunsch erscheint im Dashboard |
| E2E-04 | Kunde sagt Termin auf der Statusseite ab | Dashboard zeigt „Vom Kunden abgesagt“ mit Grund |
| E2E-05 | Statistik öffnen | Kacheln, Spitze, Stoßzeit und Terminquote werden angezeigt |
| E2E-06 | Admin legt Mitarbeiterin und Admin im Dialog an, beide melden sich an | Anmeldung beider Konten erfolgreich, richtige Rolle (DEF-016) |
| E2E-07 | Mitarbeiterin ändert eigenes Passwort | Altes Passwort ungültig, neues gültig |
| E2E-08 | CSV-Export bei Terminanfragen | Datei `terminanfragen-JJJJ-MM-TT.csv` mit Semikolon, deutschen Spalten, BOM (DEF-017) |
| E2E-09 | Dashboard auf dem Handy (390 × 844) | Menü bedienbar, kein seitliches Scrollen, Zahl offener Vorgänge im Tab-Titel (DEF-018) |
| E2E-10 | Suche (Strg+K) nach „Erika“ → Kunde → Zeitleiste → Eintrag | Kundenhistorie mit 2 Kontakten; Klick öffnet die Terminanfrage direkt (`?open=`) |
| E2E-11 | Neuer Rückrufwunsch, während das Dashboard offen ist | Live-Hinweis „Neuer Rückrufwunsch“; „Öffnen“ zeigt den Vorgang mit Verlauf |
| E2E-12 | Tagesplan für einen Tag mit Termin um 12:00 | Termin, offene Rückrufe; in der Druckansicht sind Menü und Knöpfe ausgeblendet |
| E2E-13 | Admin wählt in den Einstellungen „Inspektion“ statt „Reifenwechsel“ für die Direktbuchung | Standard Reifen-/Ölwechsel angehakt; nach Speichern und Neuladen bleibt die Auswahl |
| E2E-14 | Rückrufe: „Heute“, gestriges Datum, „Erledigte löschen“ abbrechen und bestätigen, einzelne Zeile löschen | Gestern leer mit Hinweis; Abbrechen löscht nichts; nur Erledigte verschwinden; Knopf danach „(0)“ und gesperrt |
| E2E-15 | Bestätigten Termin im Tagesplan abhaken, zweiten im Kalender | Status „Erledigt“ mit ✓; im Kalender „✓ erledigt“, Knopf verschwindet |
| E2E-16 | Terminanfragen: zwei abgelehnte und eine offene; eine abgelehnte per Haken auswählen und löschen | Haken der offenen Anfrage gesperrt; Haken öffnet keine Detailansicht; Rückfrage nennt „1 ausgewählte Terminanfrage“; nur die ausgewählte verschwindet; Knopf danach „(0)“ und gesperrt |

### 2.3 Komponententests Backend (`backend/tests/component/`)

**Terminanfragen** (`test_api_appointments.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| CT-APPT-01 | Anfrage ohne Zeitfenster, Nummer „0461 123456“ | 201, Status offen, Nummer als `+49461123456` |
| CT-APPT-02 | Anfrage mit Zeitfenster | Status vorgeschlagen, Kalender reserviert, **nicht** bestätigt |
| CT-APPT-03 | Zweite Anfrage im selben Fenster | 409 (Doppelbuchung) |
| CT-APPT-04 | Abgelehnte Doppelbuchung | Kein verwaister Datensatz |
| CT-APPT-05 | offen → vorgeschlagen → bestätigt → erledigt | Jeder Schritt 200, Endstatus erledigt |
| CT-APPT-06 | offen → bestätigt | 409 (ohne Zeitfenster keine Bestätigung) |
| CT-APPT-07 | Ablehnen | Zeitfenster wieder frei |
| CT-APPT-08 | Zeitfenster ändern | Reservierung verschoben, kein zweiter Eintrag |
| CT-APPT-09 | Zeitfenster in der Vergangenheit | 400 |
| CT-APPT-10 | Unvollständige Nummer | 422 |
| CT-APPT-11 | Filter nach Status, Löschen | Nur passende Einträge; nach Löschen 404 |

**Anmeldung, Rechte, Einstellungen** (`test_api_auth_and_settings.py`, `test_security.py`, `test_user_management.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| CT-AUTH-01 | Geschützte Endpunkte ohne Token | 401 |
| CT-AUTH-02 / -03 | Login richtig / falsch | 200 mit Token / 401 |
| CT-AUTH-04 | Passwort in der Datenbank | Nur als Hash gespeichert |
| CT-AUTH-05 / -06 | Ungültiges Token / Gesprächs-Token im Dashboard | 401 |
| CT-SET-01 | Mitarbeiter ändert Firmendaten | 403 |
| CT-SET-02 / -03 | Admin ändert Öffnungszeiten gültig / ungültig | 200 / 422 |
| CT-SET-04 | Status der Integrationen | Kein API-Schlüssel in der Antwort |
| CT-SET-05 | Öffentliche Firmendaten ohne Login | 200 |
| CT-SET-06 | Direkt buchbare Leistungen: Standard, Auswahlliste, unbekannter Schlüssel | Reifen-/Ölwechsel; 6 Wahlmöglichkeiten; 422 |
| CT-SET-07 | Eigene Leistung speichern und anhaken; doppelter Name, Problemwort, falscher Schlüssel; gelöscht aber noch angehakt | Gespeichert (bereinigt, feste Reihenfolge); sonst 422 (US-39) |
| SEC-01 | 11 falsche Logins hintereinander | 10 × 401, dann 429 |
| SEC-02 | Beliebige Antwort | Header `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` |
| USR-01 | Admin legt Mitarbeiter und Admin an | 201; beide können sich anmelden |
| USR-02 | Doppelte E-Mail (andere Großschreibung), Passwort < 10 Zeichen | 409 / 422 |
| USR-03 | Mitarbeiter ruft Benutzerverwaltung auf | 403 |
| USR-04 | Admin entzieht sich Admin-Rechte, deaktiviert oder löscht sich | 400 |
| USR-05 | Rolle ändern, Passwort zurücksetzen, löschen | Neue Rolle aktiv, neues Passwort gilt, 204 |
| USR-06 | Letzter aktiver Admin soll Rolle verlieren | Verhindert; mit zweitem Admin erlaubt |
| USR-07 | Eigenes Passwort ändern: falsch / gleich / zu kurz / gültig | 400 / 400 / 422 / 204; altes Passwort danach ungültig |

**Rückrufe, Wissensbasis, Gespräche, Kalender, Übersicht** (`test_api_records.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| CT-CB-01 / -02 | Rückruf anlegen → in Bearbeitung → erledigt; ohne Grund / mit falscher Nummer | Statuswechsel gespeichert; 422 |
| CT-KB-01 / -02 | Wissenseintrag anlegen, suchen, ändern, löschen; Filter | CRUD funktioniert; Filter liefert nur Passendes |
| CT-CONV-01..03 | Manuelles Gespräch; Filter; Löschen eines Gesprächs mit Rückruf | Rückruf bleibt erhalten, nur der Verweis entfällt |
| CT-DASH-01 | Kennzahlen | Entsprechen exakt den gespeicherten Daten |
| CT-CAL-01 / -02 | Sperrzeit anlegen; Termin als Sperrzeit löschen | Fenster nicht mehr frei; Löschen verweigert |
| CT-CAL-03 | Termin bestätigen und erledigen, Kalender abrufen (`test_cleanup.py`) | Eintrag mit `appointment_status` „erledigt“; Sperrzeiten ohne Status |
| CT-DAY-01 | Listen mit `?day=` (Rückruf von gestern, Gespräch von gestern, Termin mit und ohne Zeitfenster) | Nur Einträge des Tages; Termin ohne Zeitfenster bei keinem Tag; ungültiges Datum 422 |
| CT-CUST-01 | Erster Kontakt (Termin), zweiter mit anderer Schreibweise, anderer Kunde, Gespräch; nur Statuswechsel (`test_customers.py`) | K-10001 für alle Kontakte derselben Nummer, K-10002 für den anderen; Name des letzten Kontakts, E-Mail bleibt; Status ändert nichts |
| CT-CUST-02 | Übersicht mit bestätigtem Termin, offenem und erledigtem Rückruf, 60 Tage altem Kunden | Kennzahlen 2/1/1/1; Zählung je Kunde; nächster Termin; Filter offen/stamm/neu; Suche nach Name, K-Nummer, Nummer, Telefon; Sortierungen; 422; 401 |
| CT-CUST-03 | Letzten Kontakt löschen, dann gleiche Nummer erneut | Kunde gelöscht; neue Nummer K-10002 (keine Wiederverwendung) |
| CT-CUST-04 | Telefonnummer einer Terminanfrage ändern | Kontakt gehört zum neuen Kunden; verwaister Kunde gelöscht |
| CT-CUST-05 | Suche nach „K-10001“, Kundenhistorie | Kunde mit Nummer und 2 Kontakten, beide Vorgänge als Treffer; Historie enthält `number` |
| CT-QA-01 | Frage aus der Wissensbasis beantwortet, Gespräch erledigt (`test_quality.py`) | Urteil „gut“; Anliegen, Antwort, Übernahme, Wissen „ok“, Termin „entfällt“; Protokoll enthält Frage, keine Kundendaten |
| CT-QA-02 | Frage ohne Treffer, Rückruf; gleiche Frage in zweitem Gespräch anders geschrieben | Urteil „prüfen“; Wissen „Problem“ mit der Frage; Antwort „Hinweis“; Übernahme „Hinweis“; Wissenslücke einmal mit Anzahl 2 |
| CT-QA-03 | Termin erst nach ungültiger Telefonnummer aufgenommen | Termin „Hinweis“ mit „ungültige Telefonnummer“ und „mit Zeitfenster“; Übernahme „bestätigt werden“ |
| CT-QA-04 | Terminwunsch ohne Anfrage, abgebrochenes Gespräch, manuelles Gespräch; Übersicht; Löschen | Termin bzw. Anliegen „Problem“; manuell „nicht bewertet“; Übersicht 2/0/2 mit beiden Gesprächen; 422; 401; Protokoll mit dem Gespräch gelöscht |
| CT-QA-05 | Wissenslücke als Suchwort an einen Eintrag gehängt | `answered_now` erst false, dann true; neuer Anruf mit derselben Frage findet den Eintrag (US-40) |
| CT-DEL-01 | Erledigten und offenen Rückruf gemeinsam löschen; danach nur den erledigten; erledigtes/offenes Gespräch | 409 und nichts gelöscht; dann `deleted: 1`, offener bleibt; offenes Gespräch 409 |
| CT-DEL-02 | Abgelehnte und vorgeschlagene Terminanfrage gemeinsam löschen; leere Liste; ohne Login | 409 „noch nicht abgeschlossen“; danach nur abgelehnte gelöscht, zweiter Versuch 404; 422; 401 |

**Webseite, Statusseite, Selbstbedienung, Benachrichtigungen** (`test_api_public.py`, `test_customer_self_service.py`, `test_notifications.py`, `test_reminders.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| CT-PUB-01..04 | Öffentliche Firmendaten und Wissensbasis | Ohne Login lesbar, keine internen Suchbegriffe, inaktive Einträge verborgen, nur lesend |
| CT-SELF-01 | Kunde sagt ab (mit Grund) | Status storniert, Fenster frei, Grund sichtbar, Bestätigungsmail (simuliert) |
| CT-SELF-02 / -03 | Zweite Absage; falsche Telefonnummer | 409; gleiche Meldung wie bei unbekannter Nummer |
| CT-SELF-04 / -07 / -08 | Änderungswunsch; neuer Vorschlag; „Wunsch erledigt“ | Wunsch vorgemerkt, Termin bleibt; neues Fenster → vorgeschlagen; Vormerkung entfernt |
| CT-SELF-05 / -06 | Telefonische Absage durch Mitarbeiter; Mail-Inhalt | Gleicher Status; Mail mit Direktlink ohne Telefonnummer |
| CT-NOTIF-01..08 | Vorgangsnummer, E-Mail-Prüfung, Versand mit/ohne Häkchen, Brevo-Format und -Fehler | Eindeutige Nummer; 422 bei ungültiger Mail; Versand nur mit Häkchen und Adresse; Fehler protokolliert statt Absturz |
| UT-NOTIF-01 | Mailvorlagen | Firmenname ohne Zusatz, Hinweis auf Hochschulprojekt |
| CT-STATUS-01..03 | Statusseite: richtig / falsche Nummer / viele Versuche | Status ohne persönliche Daten; gleiche Fehlermeldung; Begrenzung (429) |
| REM-01 | Bestätigte Termine morgen mit / ohne E-Mail, andere Status | Genau 1 Erinnerung („morgen“, Datum, Statuslink) |
| REM-02 | Erinnerungslauf zweimal | Beim zweiten Mal 0 Mails |
| REM-03 / -04 | Cron-Endpunkt ohne/mit falschem/richtigem Geheimnis; ohne konfiguriertes Geheimnis | 401 / 401 / 200; 503 |

**Sprach-KI und Bot-Tools** (`test_voice_session.py`, `test_voice_tools.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| CT-VOICE-01 / -02 | Token-Abruf bei ElevenLabs (simuliert); abgelehnter Schlüssel | Key nur im Header; verständliche 503 |
| CT-VOICE-03 / -04 | Gesprächsstart ohne / mit Zugangsdaten | 503 ohne Datensatz; Antwort mit Gesprächs-Token, **nie** mit API-Key |
| CT-VOICE-05 | 11 Gesprächsstarts pro Stunde von einer IP | 429 |
| CT-VOICE-06 | Gesprächsende mit Verlauf | Verlauf nur gespeichert, wenn in den Einstellungen erlaubt |
| CT-TOOL-01..07 | Tool-Aufrufe ohne Gesprächs-Token, unbekanntes Tool, Öffnungszeiten, fremde Anfrage | 401; 404/422; Ablehnung außerhalb der Öffnungszeiten; fremde Anfragen nicht änderbar; jede Tool-Beschreibung vollständig (DEF-008) |
| CT-TOOL-08 | Bot speichert E-Mail | Vorgangsnummer zurück; ungültige Mail → Rückfrage |
| CT-TOOL-URG-01..03 | Bot nimmt Rückruf „springt nicht an“ auf; Termin mit `urgency`; Gespräch mit Mitarbeiter-Markierung | Rückruf und Gespräch „Dringend“, Verlauf „KI-Assistent“; Termin „Unfall/Versicherung“, normaler Termin ohne; Mitarbeiter-Markierung bleibt (US-43) |
| CT-TOOL-DUR-01/02 | `check_availability` mit „Inspektion“; Terminanfrage „Ölwechsel“ um 8:00; Kalender-API mit und ohne `service_type` | Fenster 07:30–10:30, 08:30–11:30 …, `duration_minutes` 180; Termin 8:00–8:30; Standard 60 Min., Reifenwechsel 45 Min. (US-44) |

**Statistik, Export, Datenschutz, Suche, Verlauf** (`test_analytics.py`, `test_export.py`, `test_retention.py`, `test_search.py`, `test_activity.py`)

| ID | Eingabe | Erwartet |
|---|---|---|
| AN-01 | 3 Gespräche an 2 Tagen zu festen Uhrzeiten | 30 Tageswerte, richtige Werte je Tag/Stunde/Kategorie, Ø-Dauer 180 s |
| AN-02 | 6 Terminanfragen mit verschiedenen Ergebnissen | Trichter (6, 2, 1, 1, 2); Top-Leistungen sortiert |
| AN-03 | Gespräche mit und ohne Rückruf | Quote ohne Rückruf 0,5 |
| AN-04 | Endpunkt ohne Login / `days=3` / leere DB | 401 / 422 / 200 mit leeren Werten |
| AN-05 | Manuell erfasstes Gespräch | Zählt nicht zur Gesprächsdauer |
| AN-06 | Gespräche im Zeitraum davor | Vergleichswert korrekt (1 jetzt, 2 davor) |
| EXP-01 | Export Terminanfragen | `text/csv`, Dateiname mit Datum, deutsche Spalten und Status, Umlaute korrekt |
| EXP-02 | Zellen mit `=`, `@`, `+` | Mit `'` entschärft (keine Excel-Formel) |
| EXP-03 | Export Gespräche | Dauer „3,0“, deutsche Labels, **kein** Gesprächsverlauf |
| EXP-04 | Ohne Login / unbekannte Art | 401 / 404 |
| RET-01 / -02 | Abgeschlossene Vorgänge älter als die Frist / offene oder neue | Gelöscht inkl. Benachrichtigungen / bleiben erhalten |
| RET-03 | Abruf der Übersicht | Löschfrist wird dabei durchgesetzt |
| SRCH-01 | Suche nach Name, Telefonfragment, Vorgangsnummer | Treffer je Art und passender Kunde |
| SRCH-02 | Suche nach `%` oder `_` | Werden als Zeichen gesucht, nicht als Platzhalter |
| SRCH-03 | Kundenhistorie einer Nummer | Alle Kontakte, Zeitleiste neueste zuerst |
| SRCH-04 / -05 | Unbekannte / ungültige Nummer; ohne Login; 1 Zeichen | 404 / 422; 401; 422 |
| ACT-01 | Mitarbeiter legt an, schlägt vor, bestätigt mit Notiz, bearbeitet | 4 Einträge mit Namen der Person und lesbarem Text |
| ACT-02 | Bot legt Rückruf an, Mitarbeiter ändert Status | „KI-Assistent“ bzw. „Status geändert: In Bearbeitung“ |
| ACT-03 | Kunde sagt über die Statusseite ab | Eintrag von „Kunde“ mit Grund |
| ACT-04 | Vorgang löschen; Eintrag älter als Frist | Verlauf gelöscht |
| ACT-05 | Ohne Login; unbekannte Art | 401; 422 |
| ACT-06 | Mitarbeiter setzt erledigten Rückruf auf „offen“ / „in Bearbeitung“; ändert Notiz und Markierung; Admin öffnet wieder | 403 mit Hinweis, Status bleibt „erledigt“; Notiz/Markierung gespeichert; Admin: „offen“, Verlauf „Wieder geöffnet: Offen“ mit Namen (US-41) |
| ACT-07 | Admin-Übersicht nach Aktionen von Mitarbeiter und Admin; Filter Person und Art | Neueste zuerst mit Vorgang „Name – Anliegen“; Namen für den Filter; Filter liefern nur passende Einträge |
| ACT-08 | Übersicht ohne Login, als Mitarbeiter, mit ungültigen Filtern | 401; 403; 422 |
| CT-MARK-01 | Markierung an Termin, Rückruf und Gespräch setzen, danach filtern, wieder entfernen | Filter liefert genau den markierten Vorgang; `null` entfernt die Markierung |
| CT-MARK-02 | Unbekannte Markierung „chef“ beim Setzen und im Filter | 422 |
| CT-MARK-03 | Zwei offene Vorgänge „Dringend“, danach einer erledigt und einer abgelehnt | Seitenleiste zählt 2, danach 0 |
| CT-CSYNC-01 | Zwei Rückrufe aus einem Gespräch nacheinander erledigen, Admin setzt einen wieder „in Bearbeitung“ (US-41) | Gespräch erst nach dem zweiten erledigt, danach wieder offen (US-38) |
| CT-CSYNC-02 | Gespräch von Hand erledigt, danach nur Notiz und Markierung am Rückruf geändert | Gespräch bleibt erledigt |
| CT-CSYNC-03 | Terminanfrage aus einem Gespräch ablehnen | Gespräch erledigt |
| CT-CSYNC-04 | Rückruf erledigt, während das Gespräch noch läuft | Gespräch bleibt „laufend“ |
| CT-MARK-04 | Markierung setzen und entfernen | Verlauf „Markierung gesetzt: Wartet auf Teile“ und „Markierung entfernt“ mit Namen, kein „Angaben bearbeitet“ |

### 2.4 Unit-Tests Backend (`backend/tests/unit/`)

| ID | Eingabe | Erwartet |
|---|---|---|
| UT-APPT-01 / -02 | Alle Statuspaare (parametrisiert, 30 Fälle) | Nur erlaubte Übergänge laut Zustandsautomat, z. B. kein offen → bestätigt |
| UT-CAL-01..07 | Aneinandergrenzende Termine, Öffnungszeiten, Sonntag, belegte und vergangene Fenster | Keine Überschneidung bei Berührung; 10 Fenster Mo–Fr ab 7:30; keine Fenster sonntags; Konflikt wirft Fehler; deutsches Format |
| UT-PHONE | Gültige und ungültige Nummern (parametrisiert) | Einheitlich `+49…`; zu kurze/ungültige abgelehnt |
| UT-KB-25 | „Welche Reifengröße hat mein Auto?“ (kein Modell genannt) | Allgemeiner Eintrag vorn, kein beliebiger Modell-Eintrag |
| UT-KB-22..24 | „Golf 7 2.0 TDI, wie viel Öl?“; „C-Klasse“ / „C Klasse“ | Nur der passende Ölmengen-Eintrag, kein zweites Modell; C-Klasse von A- und E-Klasse unterschieden |
| UT-KB-26 | Fragen mit Synonym, das im Eintrag fehlt: „Bremsklötze vorne“, „Ölservice“, „KVA“, „Leihauto“, „Akku“ | Preis Bremsenservice, Preis Ölwechsel, Kostenvoranschlag, Ersatzwagen, Batterie-Check (US-40) |
| UT-KB-27 | Neuer Eintrag nur mit „Hauptuntersuchung“; Fragen „TÜV am Samstag“ und „Macht ihr auch TÜV?“ | Neuer Eintrag gefunden und vorn; bei „TÜV“ allein bleibt „Hauptuntersuchung (HU/TÜV)“ vorn |
| UT-KB-28 | Synonymliste selbst | Jedes Wort normalisiert, ein Wort, in genau einer Gruppe |
| UT-KB-29 | Hörfehler: „Inspecktion“, „Ersatzwagn“, „Zahnrimen“ | Preis Inspektion, Ersatzwagen, Zahnriemen-Eintrag vorn (US-42) |
| UT-KB-30 | Ähnlichkeitsregel selbst | Ein Buchstabe ersetzt/fehlend/zu viel zählt; zwei Unterschiede, kurze Wörter, anderer Anfangsbuchstabe nicht |
| UT-KB-31 | „Inspektion“ und „Inspecktion“ | Gleicher Eintrag vorn, Hörfehler mit geringerer Punktzahl |
| UT-URG-01..03 | Schilderungen wie „springt nicht an“, „Auffahrunfall“, „rote Warnleuchte“; „unfallfrei“, „Verbrauch“, „Zeitspanne“; Angabe der KI | Dringend bzw. Unfall/Versicherung (Unfall geht vor); keine Markierung bei Alltagsanliegen; Angabe der KI zählt, „wartet_auf_teile“ wird ignoriert (US-43) |
| UT-AGENT-01/02 | Werkzeug-Dateien und Agent-Konfiguration für ElevenLabs | Entsprechen `TOOL_DEFINITIONS`; `urgency` nur mit zwei Werten; Fachbegriffe ohne Doppelte in `asr.keywords` |
| UT-DUR-01..03 | Ölwechsel, Reifenwechsel, Inspektion, HU, Bremsen, Zahnriemen …; „Ölwechsel und Reifenwechsel“; „Karosserie“, leer | Feste Dauer je Leistung (30–240 Min.); 75 Min. addiert, höchstens 480; sonst Standarddauer (US-44) |
| UT-KB-01..20 | Umlaute, Füllwörter, Detail- und Preisfragen, inaktive Einträge | Bester Eintrag vorn; unbekanntes Thema ohne Treffer; inaktive ignoriert |
| UT-DEPLOY-01..07 | Datenbank-URL, SQLite auf Vercel, Pool, IP hinter Proxy | psycopg-Treiber; SQLite verweigert; kein eigener Pool; erste IP aus `X-Forwarded-For` |
| UT-ISO-01 | Lokale `.env` mit echten Schlüsseln | Tests sehen keine Schlüssel (DEF-015) |
| UT-RTN-01..04 | Freitext-Leistungen („Räderwechsel auf Winterreifen“, „Öl wechseln“, „TÜV / HU“), freigegeben/nicht freigegeben, Problemhinweise | Erkannt; nur freigegebene Leistung ohne Problemhinweis direkt buchbar |
| UT-RTN-05/06 | Eigene Leistung „Scheibenwischer wechseln“ (Suchwort „Wischblätter“): ganzer Name, Suchwort, Umlaut-Schreibweise, nur „wechseln“, Problemwort; nicht angehakt; gemischt mit Inspektion | Nur ganzer Name oder Suchwort ohne Problemwort und mit Haken direkt buchbar (US-39) |
| UT-SEED-01..03 | Leere / vorhandene / ungültige Admin-Adresse | Standardadresse; kein zweites Konto; Abbruch (DEF-014) |
| UT-RL-01 | Bremse nach Ablauf des Zeitfensters (liegt in `tests/component/test_voice_session.py`) | Wieder freigegeben |

### 2.5 Frontend-Tests (`frontend/tests/`)

| ID | Eingabe | Erwartet |
|---|---|---|
| FE-UT-API-01..07 | Fehlerantworten, leere Parameter, 401, Gesprächs-Token | Deutsche Fehlermeldungen; Abmeldung bei 401; richtiges Token |
| FE-UT-FMT-01..05 | Zeiten, leere Werte, Zeitfenster | Keine UTC-Verschiebung; „–“ für leer; deutsches Format |
| FE-UT-LBL-01..03 | Statusübergänge im Frontend | Identisch mit dem Backend; jedes Label deutsch |
| FE-UT-LBL-04 | Markierungen im Frontend | Werte, Bezeichnungen und Reihenfolge identisch mit `enums.py` und `labels.py` |
| FE-UT-SVC-01..06 | Leistungskatalog aus der Wissensbasis | Beschreibung, Preis, Details gebündelt; eindeutige Adressen |
| FE-UT-VOICE-01..04 | Trennungsgründe der Sprach-KI | Normales Ende ohne Meldung; Code 3000 verständlich erklärt (DEF-013) |
| FE-UT-LIVE-01..04 | Live-Hinweise unten rechts | Beim ersten Laden kein Hinweis; neuer Vorgang genau einmal; nach Löschen nachrutschender alter Vorgang wird nicht gemeldet (DEF-024) |
| FE-CT-01..05 | StatusBadge, Modal, Sprachdemo | Deutsche Status; Escape schließt; ohne Zugangsdaten deaktiviert; Mikrofon verweigert → Meldung |
| FE-CT-07..10 | Gesprächsende, Ablehnung, Auflegen durch Bot, Datums-Kontext | Kein Absturz (DEF-012); Kontext genau einmal |
| FE-CT-NOTIF-01..04 | Benachrichtigungsdialog und -protokoll | Vorschau, Empfänger, Häkchen steuert Versand; Fehlergrund sichtbar |
| FE-CT-STATUS-01..05 | Statusseite | Status anzeigen; Absage nur nach Rückfrage; Direktlink füllt nur Vorgangsnummer |
| FE-CT-WEB-01..11 | Webseite, Navigation, Leistungsseiten, Anruf-Widget | Inhalte aus Firmendaten und Wissensbasis; Widget öffnet/schließt; ohne KI kundengerechter Hinweis |
| FE-CT-CUST-01..02 | Kundenübersicht (US-32) | Kennzahlen, Kundennummer, „1 offen“, Link zur Kundenhistorie; Filterkachel und Suche gehen als `filter`/`q` an die API, Kachel ist `aria-pressed` |
| FE-CT-QA-01..03 | Qualitätsprüfung und Seite „KI-Qualität“ (US-33) | Urteil und jedes Ergebnis als Text; manuell „nicht bewertet“; Quote, beschrifteter Balken je Prüfpunkt, Wissenslücke, Links zu den Gesprächen |
| FE-CT-QA-04/05 | Wissenslücke über „Als Suchwort ergänzen“ an „Ersatzwagen“ hängen; Suchwort anhängen ohne Doppelte | PATCH mit angehängter Frage, danach „Wird jetzt beantwortet“ statt der Aktionen (US-40) |
| FE-CT-KB-01 | Wissensbasis mit `?neu=<Frage>` öffnen | Neuer Eintrag mit Hinweis, Frage als Titel und Suchwort |
| FE-CT-MARK-01..03 | Markierungen (US-37): Etikett, Auswahl, Filter | Deutsche Bezeichnung, ohne Markierung kein Etikett; „Keine Markierung“ liefert `null`; Filter mit „Alle“ und vier Markierungen |
| FE-CT-MARK-04 | Markierungsauswahl an offenem und abgeschlossenem Vorgang | Hinweis „zählt nicht in der Seitenleiste“ nur bei abgeschlossenem, markiertem Vorgang |
| FE-CT-MARK-05 | Seite „Markierungen“ mit einem erledigten markierten Gespräch | Gespräch steht unter „Abgeschlossen (1)“, nicht bei den offenen Gesprächen |
| FE-CT-ACT-01/02 | Rückrufliste mit erledigtem und offenem Rückruf als Mitarbeiter bzw. Admin | Mitarbeiter: Hinweis statt Statusauswahl nur beim erledigten; Admin: Auswahl, PATCH `status: offen` (US-41) |
| FE-CT-ACT-03/04 | Seite „Aktivitäten“ als Admin bzw. Mitarbeiter | Admin: Zeile mit Person, Aktion, Link zum Vorgang, „gelöscht“ ohne Vorgang, Personenfilter in der Anfrage; Mitarbeiter: Hinweis, keine Anfrage an `/api/activity` |
| FE-CT-DB-01 | Eigene Leistung mit Suchwörtern hinzufügen, dann abwählen | Erscheint angehakt mit Suchwörtern, Schlüssel `eigen_…`, Feld wieder leer; Abwählen entfernt den Haken (US-39) |
| FE-CT-DB-02 | Bestehenden Namen hinzufügen; eigene Leistung entfernen | Meldung „gibt es schon“; Entfernen nimmt sie auch aus der Auswahl |
| FE-CT-DB-03 | Suchwörter mit Leerzeichen, leeren Einträgen und Doppelten | Bereinigte Liste ohne Doppelte |
| FE-CT-THEME-01..03 | Umschalter Hell/Dunkel; gespeicherte Wahl beim Laden; Umschalter in der Kopfzeile der Webseite | `data-theme` wechselt, Wahl im Browser gespeichert, `aria-pressed` stimmt; Start-Skript setzt die gespeicherte Wahl vor React; Webseite bietet den Umschalter an (US-31) |

---

## 3. Ergebnisse

### Letzte Läufe

Letzter CI-Lauf auf GitHub Actions: Nr. 48610733218 (Commit `1680576`, nach dem Umbenennen der Commit-Nachrichten `e7c0280`), alle drei Jobs grün.

| Ebene | Bestanden | Fehlgeschlagen | Wo ausgeführt |
|---|---|---|---|
| Backend: Unit + Komponente + Akzeptanz | 328 | 0 | lokal 15.12.2026 (Windows 11, Python 3.15), nach Termindauer je Leistung (UT-DUR, CT-TOOL-DUR); davor 311 nach Hörfehlern und Bot-Markierungen, 283 nach Aktivitäten, 280 nach Synonymen und Wissenslücken, 272 nach den eigenen Leistungen für die Direktbuchung (AT-29, CT-SET-07, UT-RTN-05/06); davor 264 nach dem automatischen Gesprächsstatus (AT-27, AT-28, CT-CSYNC-01..04); davor 258 nach den Markierungen (CT-MARK-01..04); davor 254 nach Zahnriemen und Motorabfrage (AT-24..26); davor 251 nach den Ratgeberfragen (AT-18..23, UT-KB-25); davor 244 nach den Ölmengen (AT-17, UT-KB-22..24); davor 239 lokal 10.12.2026 nach Antwortzeittest und Überarbeitung der Code-Standards; GitHub Actions 10.12.2026, Lauf 48610733218 mit damals 238 Tests (Ubuntu, Python 3.13) |
| Frontend: Unit + Komponente | 82 | 0 | lokal 13.12.2026, nach Aktivitäten (FE-CT-ACT-01..04); davor 78 nach den Wissenslücken, 75 nach den eigenen Leistungen für die Direktbuchung (FE-CT-DB-01..03); davor 72 nach dem Bereich „Abgeschlossen“ der Markierungen (FE-CT-MARK-04, -05); davor 70 nach den Markierungen (FE-CT-MARK-01..03, FE-UT-LBL-04); davor 66 nach Behebung von DEF-024; davor 62 in GitHub Actions 10.12.2026, Lauf 48610733218 (Node 22) |
| End-to-End (Browser) | 16 | 0 | lokal 12.12.2026 (Edge), nach neuem Design und Auswahl per Haken (E2E-16); davor 15 in GitHub Actions 10.12.2026, Lauf 48610733218 (Edge) |
| Lint/Format/Typen | ruff, ESLint, Prettier, TypeScript ohne Befund | – | lokal und GitHub Actions 10.12.2026 |

**Testabdeckung Backend:** 96 % der Anweisungen (Stand 15.12.2026) (`pytest --cov=app`). Am niedrigsten: `app/seed.py` (51 %,
Einspielen der Testdaten), `app/database/session.py` (81 %, Pfade nur für den Online-Betrieb).

### Entwicklung der Testanzahl

| Datum | Backend | Frontend | Browser | Beleg |
|---|---|---|---|---|
| 02.12.2026 | 98 (erster Lauf: 89 bestanden, 9 fehlgeschlagen → DEF-001..004) | – | – | DEFECT_LOG, Commit `93396bb` |
| 10.12.2026 (vormittags) | 204 | 54 | 12 | CI-Lauf 48424620596 |
| 10.12.2026 (Direktbuchung, Reifengrößen) | 225 | 54 | 13 | CI-Lauf 48552419005 |
| 10.12.2026 (Tagesfilter, Löschen, Abhaken) | 229 | 54 | 15 | CI-Lauf 48557359549 |
| 10.12.2026 (Dunkelmodus Dashboard) | 229 | 56 | 15 | CI-Lauf 48598506450 |
| 10.12.2026 (Dunkelmodus Webseite) | 229 | 57 | 15 | lokale Läufe |
| 10.12.2026 (Kundenübersicht, Kundennummer) | 234 | 59 | 15 | CI-Lauf 48604867813 |
| 10.12.2026 (KI-Qualitätsprüfung) | 238 | 62 | 15 | CI-Lauf 48610733218 |
| 10.12.2026 (Antwortzeittest NFR-10) | 239 | 62 | 15 | lokale Läufe oben |
| 12.12.2026 (Werkstatt-Design, Auswahl per Haken) | 239 | 62 | 16 | lokale Läufe |
| 12.12.2026 (Live-Hinweise, DEF-024) | 239 | 66 | 16 | lokale Läufe |
| 12.12.2026 (Ölmengen, US-34) | 244 | 66 | 16 | CI-Lauf 49026302640 |
| 12.12.2026 (Ratgeberfragen, US-35) | 251 | 66 | 16 | lokale Läufe oben |
| 12.12.2026 (Zahnriemen, US-36) | 254 | 66 | 16 | lokale Läufe oben |
| 12.12.2026 (Markierungen, US-37) | 258 | 70 | 16 | lokale Läufe oben |
| 13.12.2026 (Gesprächsstatus, US-38) | 264 | 70 | 16 | lokale Läufe oben |
| 13.12.2026 (Markierungen: Bereich „Abgeschlossen“) | 264 | 72 | 16 | lokale Läufe oben |
| 13.12.2026 (Eigene Leistungen Direktbuchung, US-39) | 272 | 75 | 16 | lokale Läufe oben |
| 13.12.2026 (Wissenslücken und Synonyme, US-40) | 280 | 78 | 16 | lokale Läufe oben |
| 13.12.2026 (Erledigt nur durch Admin, Aktivitäten, US-41) | 283 | 82 | 16 | lokale Läufe oben |
| 13.12.2026 (Hörfehler, Fachbegriffe, Bot markiert, US-42/43) | 311 | 82 | 16 | lokale Läufe oben |
| 15.12.2026 (Termindauer je Leistung, US-44) | 328 | 82 | 16 | lokale Läufe oben |

### Gefundene Fehler

24 Fehler sind dokumentiert ([DEFECT_LOG.md](DEFECT_LOG.md)), alle behoben und nachgetestet:

| Gefunden durch | Anzahl | Beispiele |
|---|---|---|
| Automatisierte Tests (Unit, Komponente, Browser, CI) | 11 | DEF-001..004, DEF-015, DEF-017..019, DEF-021..023 |
| Integrationstests bei der Einrichtung der Sprach-KI | 2 | DEF-008, DEF-009 |
| Manuelle Tests (Klicktests, erstes echtes Sprachgespräch) | 5 | DEF-005..007, DEF-010, DEF-011 |
| Rückmeldung des Teams zur Online-Version | 4 | DEF-012, DEF-013, DEF-016, DEF-024 |
| Durchsicht von Skript- und Server-Ausgaben | 2 | DEF-014, DEF-020 |

_(Zuordnung nach dem Feld „Gefunden durch“ im Fehlerprotokoll.)_

### Offene manuelle Tests

| ID | Inhalt | Status |
|---|---|---|
| MT-VOICE-02 / -03 | Echtes Sprachgespräch nach den Korrekturen DEF-010..012 | **Offen** – braucht Mikrofon und ElevenLabs-Guthaben (Team) |
| Nutzertests | End-User-Tests mit realen Personen (PR-29) | Offene Tests mit Kommilitonen, weiteren Personen und einer Fachabteilung mit 20 Mitarbeitenden durchgeführt (FB-05..07); strukturierte Runde nach [USER_TESTS.md](USER_TESTS.md) als nächster Schritt |
