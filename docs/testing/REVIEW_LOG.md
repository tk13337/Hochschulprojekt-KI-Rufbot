# Review-Protokoll

Durchgeführte Reviews nach [REVIEW_GUIDELINES.md](REVIEW_GUIDELINES.md). Neue Einträge oben anhängen.

> Hinweis zur Durchführung: RV-01 und RV-02 hat der KI-Assistent (Claude Code) nach den Checklisten
> durchgeführt und dokumentiert. Reviews durch Teammitglieder werden mit Namen ergänzt.

---

## RV-02 – Code-Review: Suche, Verlauf, Live-Hinweise, Tagesplan

| Feld | Inhalt |
|---|---|
| Datum | 10.12.2026 |
| Gegenstand | `backend/app/services/search_service.py`, `activity_service.py`, `models/activity.py`, `api/routes/activity.py`; `frontend/components/live/LiveAlerts.tsx`, `components/search/GlobalSearch.tsx`, `app/dashboard/tagesplan/page.tsx` (Commit `9c15d86`) |
| Checkliste | C (Code) |
| Gutachter | KI-Assistent (Claude Code) |

| Nr. | Fundstelle | Befund | Schwere | Entscheidung |
|---|---|---|---|---|
| 1 | `models/activity.py` | Der Verlauf hat bewusst **keinen Fremdschlüssel** (ein Eintrag gehört zu Terminanfrage oder Rückruf). Damit muss jeder Löschweg den Verlauf selbst mitlöschen. | Mittel | **Kein Fehler:** Alle drei Löschwege geprüft (`delete_appointment`, `delete_callback`, Löschfrist in `retention_service`); abgesichert durch ACT-04. Entscheidung im Docstring des Modells begründet. |
| 2 | `LiveAlerts.tsx` | Live-Hinweise erscheinen auch für Vorgänge, die man **selbst** im Dashboard angelegt hat. | Gering | **Zurückgestellt:** Die Übersicht liefert keine Information, wer angelegt hat. Nutzen gering, kein Fehlverhalten. Kandidat für Nutzertest-Rückmeldung. |
| 3 | `LiveAlerts.tsx` | Kommen innerhalb von 30 s mehr als 10 neue Vorgänge, zeigen die Hinweise nur die 10 neuesten (Liste „Aktuelle Aktivitäten“ ist auf 10 begrenzt). | Gering | **Zurückgestellt:** Für eine Werkstatt unrealistisch; Listen und Zähler zeigen trotzdem alles. |
| 4 | `LiveAlerts.tsx` | Zeitgeber zum Ausblenden eines Hinweises werden beim Abmelden nicht abgeräumt. | Gering | **Kein Fehler:** React 19 ignoriert Zustandsänderungen nach dem Abbau ohne Warnung; keine Auswirkung. |
| 5 | `search_service.py` | Gesucht wird mit `ILIKE` über mehrere Spalten ohne Index. | Gering | **Zurückgestellt:** Bei Werkstatt-Datenmengen (Hunderte bis wenige Tausend Vorgänge, Löschfrist) schnell genug; bei Wachstum Volltextindex in PostgreSQL. |
| 6 | `search_service.py` | Datenschutz: Durchsucht werden Namen, Nummern, Anliegen und Zusammenfassungen, **nicht** die Gesprächsverläufe. | – | **Positiv bestätigt** (Datensparsamkeit). |
| 7 | `search_service.py` | Eingaben wie `%` oder `_` könnten als Platzhalter wirken. | – | **Positiv bestätigt:** Muster werden maskiert, abgesichert durch SRCH-02. |
| 8 | `activity_service.log` | Eigener Commit je Eintrag: Schlägt ein späterer Schritt fehl (z. B. E-Mail), bleibt der Eintrag „Status geändert“ trotzdem stehen. | Gering | **Gewollt:** Der Statuswechsel ist zu diesem Zeitpunkt bereits gespeichert; der Mailversuch wird separat protokolliert. |
| 9 | `tagesplan/page.tsx` | Filter `requested_start.startsWith(day)` setzt voraus, dass das Backend Zeiten ohne Zeitzone in Firmenzeit liefert. | Gering | **Kein Fehler:** So im ganzen System festgelegt (`now_local`, FE-UT-FMT-01); abgesichert durch E2E-12. |

**Ergebnis:** freigegeben. Keine kritischen Befunde; zwei Punkte für die Rückmeldung aus Nutzertests vorgemerkt (Nr. 2, 3).

---

## RV-01 – Inspektion: Docstrings gegen Code

| Feld | Inhalt |
|---|---|
| Datum | 09.12.2026 |
| Gegenstand | 183 neu geschriebene Docstrings im Backend (Commit `27d3ca9`) |
| Checkliste | C – „Docstring stimmt mit dem Code überein“ |
| Gutachter | KI-Assistent (Claude Code) |
| Vorgehen | Stichprobe aller Aussagen über Verhalten (Statuscodes, Fehlerklassen, Nebenwirkungen) gegen den Quelltext |

| Nr. | Fundstelle | Befund | Schwere | Entscheidung |
|---|---|---|---|---|
| 1 | `notifications/providers.py`, `BrevoEmailProvider` | Docstring nannte die Fehlerklasse `EmailSendError`; tatsächlich heißt sie `NotificationSendError`. | Mittel | **Behoben** |
| 2 | `services/analytics_service.py`, `get_analytics` | Docstring überschritt die Zeilenlänge (ruff E501). | Gering | **Behoben** (umgebrochen) |
| 3 | `api/routes/voice.py`, `start_session` | Aussage „ohne eingerichtete KI HTTP 503“ geprüft. | – | **Bestätigt** (Anbieter wirft 503; CT-VOICE-03) |
| 4 | `services/appointment_service.py`, `change_status` | Aussage „gibt bei Absage/Ablehnung das Zeitfenster frei“ geprüft. | – | **Bestätigt** (`_release_slot` für abgelehnt, offen, storniert; CT-APPT-07, CT-SELF-01) |
| 5 | `api/deps.py`, `require_admin` | Aussage „nur aktive Administratoren“ geprüft. | – | **Bestätigt** (inaktive Konten scheitern bereits in `get_current_user`) |

**Ergebnis:** freigegeben nach Nacharbeit.
