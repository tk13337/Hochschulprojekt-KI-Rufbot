# Architekturentscheidungen (ADR)

**Projekt:** KI-Rufbot · **Stand:** 29.12.2026
Format nach Nygard (2011): Kontext → Entscheidung → Alternativen → Konsequenzen. Neue Entscheidungen
werden unten angehängt. Eine Entscheidung wird nicht gelöscht, sondern durch eine neue „ersetzt“.

| ADR | Titel | Status |
|---|---|---|
| ADR-01 | Getrenntes Frontend (Next.js) und Backend (FastAPI) | angenommen |
| ADR-02 | Schichtenarchitektur im Backend mit fachlichen Ausnahmen | angenommen |
| ADR-03 | Sprach-KI als Dienst (ElevenLabs), Tools über unser Backend | angenommen |
| ADR-04 | Web-Anruf im Browser statt echter Telefonnummer | angenommen |
| ADR-05 | Externe Dienste hinter Schnittstellen, Demo-Modus ohne Schlüssel | angenommen |
| ADR-06 | Terminanfrage statt Buchung, Bestätigung durch Menschen | angenommen, durch ADR-13 eingeschränkt |
| ADR-07 | Hosting auf Vercel + Neon (Free-Tarife) | angenommen |
| ADR-08 | Zustandslose Anmeldung mit JWT, getrennter Token für Gespräche | angenommen |
| ADR-09 | Rate-Limit im Speicher je Instanz | angenommen (mit bekannter Grenze) |
| ADR-10 | Eine Zeitzone: Firmenzeit Europe/Berlin | angenommen |
| ADR-11 | Datensparsamkeit: kein Transkript standardmäßig, 90-Tage-Löschfrist | angenommen |
| ADR-12 | Wissenssuche ohne Vektordatenbank | angenommen |
| ADR-13 | Direktbuchung freigegebener Routineleistungen | angenommen |
| ADR-14 | Dunkelmodus über umgedeutete Farbvariablen | angenommen |
| ADR-15 | Kundentabelle mit fester Kundennummer, automatisch gepflegt | angenommen |
| ADR-16 | Regelbasierte Qualitätsprüfung aus protokollierten Werkzeug-Aufrufen | angenommen |
| ADR-17 | Gesprächsstatus folgt automatisch den daraus entstandenen Anfragen | angenommen |
| ADR-18 | „Erledigt“ nur durch Admins zurücknehmbar; Aktivitäten-Übersicht ohne Kennzahlen je Person | angenommen |
| ADR-19 | Bot markiert dringende Anrufe, abgesichert durch feste Wortmuster | angenommen |
| ADR-20 | Neues Erscheinungsbild „Graphit & Sand“, dunkel als Standard | angenommen, ergänzt ADR-14 |

---

## ADR-01 – Getrenntes Frontend und Backend

**Kontext:** Es gibt drei Oberflächen: die öffentliche Webseite, die Statusseite und das Dashboard.
Dazu kommt eine API, die auch die Sprach-KI aufruft. Im Team gibt es Python-Kenntnisse aus dem
Studium, und die Webseite soll modern und schnell sein.

**Entscheidung:** Backend in Python mit FastAPI und eine REST-API mit OpenAPI-Beschreibung. Frontend
in Next.js (React, TypeScript). Beide sind getrennt deploybar.

**Alternativen:**
- Ein einziges Next.js-Projekt mit API-Routen. Dagegen sprechen: Fachlogik in TypeScript, schwächere Testwerkzeuge für Datenbanklogik, und die Python-Kenntnisse im Team würden nicht genutzt.
- Django mit Templates. Dagegen sprechen: weniger interaktives Dashboard und eine schwierige Anbindung des Sprach-SDK im Browser.

**Konsequenzen:**
- (+) Klare Schnittstelle, die das Sprach-Frontend und das Dashboard gleich nutzen. Backend und Frontend lassen sich getrennt testen.
- (−) Zwei Deployments, CORS nötig, Typen doppelt gepflegt (`lib/types.ts`).

## ADR-02 – Schichtenarchitektur im Backend

**Kontext:** Dieselbe Fachlogik wird von mehreren Seiten aufgerufen: Dashboard, Bot-Tools,
Statusseite und Cron. Zum Beispiel muss „Zeitfenster reservieren“ überall gleich funktionieren.

**Entscheidung:** Drei Schichten. Routen sind dünn, Services enthalten die Fachlogik, Modelle die
Daten. Fachliche Fehler sind `DomainError` mit Statuscode und werden zentral übersetzt.

**Alternativen:**
- Logik direkt in den Routen. Das führt zu doppeltem Code, denn Bot-Tools und Dashboard brauchen dieselben Regeln.
- Hexagonale Architektur mit Repositories. Bei dieser Projektgröße bringt sie mehr Struktur als Nutzen.

**Konsequenzen:**
- (+) Regeln wie der Zustandsautomat stehen genau einmal im Code und lassen sich als Unit-Test prüfen (UT-APPT-*).
- (−) Services nutzen SQLAlchemy direkt. Ein Wechsel der Datenbanktechnik würde die Services betreffen. Das ist akzeptiert.

**Quellen:** Buschmann et al. 1996; Fowler 2002 (Service Layer).

## ADR-03 – Sprach-KI als Dienst, Tools über unser Backend

**Kontext:** Ein eigenes Sprachsystem aus Spracherkennung, Sprachmodell und Sprachausgabe ist im
Semester nicht realistisch. Die KI darf aber nichts erfinden und keine Termine selbst festlegen.

**Entscheidung:** ElevenLabs Conversational AI führt das Gespräch. Alles Fachliche läuft über 6
Tools, die unser Backend ausführt. Der Browser leitet die Tool-Aufrufe als „Client-Tools“ an
`POST /api/voice/tools/{name}` weiter, mit einem gesprächsbezogenen Token. Die Tool-Definitionen
stehen einmal in `voice/tools.py`, und das Skript `voice-agent/build_agent_config.py` überträgt sie
zu ElevenLabs.

**Alternativen:**
- OpenAI Realtime API. Ein Adapter dafür ist vorbereitet (`OpenAIRealtimeProvider`). Die Entscheidung fiel für ElevenLabs wegen der deutschen Stimme, des Free-Tarifs und der fertigen React-Bibliothek.
- Server-Webhooks statt Client-Tools. Dann müsste das Backend für ElevenLabs öffentlich erreichbar und abgesichert sein. Das kostet mehr Aufwand, und lokal funktioniert es nicht.

**Konsequenzen:**
- (+) Audiodaten laufen nicht über unseren Server. Der Schlüssel bleibt auf dem Server (CT-VOICE-04). Fachregeln sind testbar ohne Sprach-KI (AT-01..10).
- (−) Abhängigkeit vom Guthaben bei ElevenLabs (DEF-013). Tool-Aufrufe brauchen eine stabile Browserverbindung.

## ADR-04 – Web-Anruf statt echter Telefonnummer

**Kontext:** Eine echte Rufnummer kostet Geld und muss bestellt werden, z. B. über Twilio. Laut
Absprache im Team gibt es keine kostenpflichtigen Aktionen ohne Zustimmung.

**Entscheidung:** Das Gespräch läuft im Browser über die Webseite. Der Kanal `telefon` ist im
Datenmodell vorbereitet.

**Konsequenzen:**
- (+) Keine Kosten. Für die Vorführung reicht ein Laptop mit Mikrofon.
- (−) Echte Telefonanrufe werden nicht demonstriert. Eine spätere Anbindung ist über die Telefonie von ElevenLabs möglich, ohne das Backend zu ändern.

## ADR-05 – Externe Dienste hinter Schnittstellen, Demo-Modus

**Kontext:** Tests und lokale Entwicklung dürfen keine E-Mails senden und kein Guthaben verbrauchen
(DEF-015). Anbieter können wechseln.

**Entscheidung:** `VoiceProvider` und `EmailProvider` sind als `typing.Protocol` definiert. Eine
Fabrikfunktion wählt die Implementierung über die Konfiguration. Ohne Schlüssel greifen
`DisabledProvider` (verständliche 503) und `DemoEmailProvider` (Status „simuliert“).

**Konsequenzen:**
- (+) Alle Tests laufen ohne Netz. Die Online-Version ist auch ohne Schlüssel vorführbar. Ein Anbieterwechsel ist eine Klasse und eine Variable.
- (−) Die echten Anbieter werden nur über simulierte HTTP-Antworten (CT-VOICE-01, CT-NOTIF-07) und manuell (MT-MAIL-01) geprüft.

**Quellen:** Gamma et al. 1994 (Strategy, Adapter); Martin 2017 (Dependency Inversion).

## ADR-06 – Terminanfrage statt Buchung

**Kontext:** Ob ein Termin passt, hängt von Dingen ab, die das System nicht kennt: Ersatzteile,
Personal, Fahrzeugtyp. Eine falsche Zusage der KI verärgert Kunden.

**Entscheidung:** Die KI legt nur Anfragen an, Status „vorgeschlagen“, und das Zeitfenster wird
reserviert. Bestätigen kann nur ein Mitarbeiter. Ein Zustandsautomat (`ALLOWED_TRANSITIONS`) erzwingt
die Reihenfolge.

**Konsequenzen:**
- (+) Verlässliche Zusagen. Reservierungen verhindern Doppelbuchungen schon vor der Bestätigung (CT-APPT-03).
- (−) Der Kunde hat am Telefon noch keine Sicherheit. Deshalb gibt es Vorgangsnummer, Statusseite und Bestätigungsmail (US-06, US-10).

## ADR-07 – Hosting auf Vercel und Neon

**Kontext:** Es gibt kein Budget. Die Prüfer sollen die Software öffentlich erreichen können, und
die Daten sollen in der EU liegen.

**Entscheidung:** Beide Projekte laufen auf Vercel, das Backend als Python-Serverless-Funktion.
Die Datenbank ist Neon PostgreSQL in Frankfurt (eu-central-1). Der Cron-Job läuft über Vercel.

**Alternativen:**
- Render oder Railway: Die Free-Tarife schlafen ein bzw. sind zeitlich begrenzt.
- Ein eigener Server: Kosten und Wartung.

**Konsequenzen:**
- (+) Kostenlos, Deploy per CLI, HTTPS automatisch.
- (−) Serverless bedeutet keinen dauerhaften Speicher und keine Verbindungspools (UT-DEPLOY-03). Daraus folgt ADR-09. Migrationen müssen vor dem Deploy laufen.
- (−) Jede Anfrage baut eine neue Datenbankverbindung auf. Backend und Datenbank müssen deshalb in derselben Region laufen: In der Vercel-Standardregion Washington dauerte eine Anfrage mit Datenbank etwa 0,93 s, seit dem Wechsel nach Frankfurt (`fra1`, Datenbank ebenfalls Frankfurt) etwa 0,11 s (Rückmeldung Team 13.12.2026: Statuswechsel im Dashboard dauerten 3–4 s).

## ADR-08 – JWT-Anmeldung, getrennter Gesprächs-Token

**Kontext:** Serverless-Funktionen haben keinen gemeinsamen Sitzungsspeicher. Anrufende ohne Konto
dürfen nur „ihr“ Gespräch bedienen.

**Entscheidung:** Ein signiertes JWT (HS256) mit Claim `scope`. Der Scope für Mitarbeitende gilt für
das Dashboard. Der Scope „voice“ gilt nur für Tools und Ende des eigenen Gesprächs und läuft
schnell ab. Passwörter werden mit bcrypt gehasht.

**Konsequenzen:**
- (+) Keine Sitzungstabelle. Ein Gesprächs-Token öffnet nicht das Dashboard (CT-AUTH-06).
- (−) Tokens lassen sich vor Ablauf nicht einzeln widerrufen. Ein deaktiviertes Konto wird aber bei jeder Anfrage geprüft.

**Quellen:** RFC 7519; OWASP ASVS 4.0 (V2, V3).

## ADR-09 – Rate-Limit im Speicher je Instanz

**Kontext:** Login, Gesprächsstart (Kosten!) und Statusseite müssen gegen Durchprobieren geschützt
sein. Ein Redis-Dienst wäre ein weiterer Anbieter.

**Entscheidung:** Ein einfaches Zeitfenster-Limit im Arbeitsspeicher (`core/rate_limit.py`).

**Konsequenzen:**
- (+) Keine weitere Abhängigkeit, getestet (SEC-01, CT-VOICE-05, UT-RL-01).
- (−) **Bekannte Grenze:** Bei mehreren gleichzeitigen Serverless-Instanzen zählt jede für sich. Zusätzlich schützt das Gesprächslimit bei ElevenLabs. Bei echtem Betrieb würde man einen gemeinsamen Speicher wie Redis oder Upstash nutzen.

## ADR-10 – Firmenzeit Europe/Berlin

**Kontext:** Öffnungszeiten, Zeitfenster und Erinnerungen beziehen sich auf die Werkstatt. Server und
CI laufen in UTC, was DEF-023 ausgelöst hat.

**Entscheidung:** Alle fachlichen Zeiten werden ohne Zeitzonenangabe in Firmenzeit gespeichert und
übertragen. „Jetzt“ kommt immer aus `now_local()`.

**Konsequenzen:**
- (+) Das Frontend zeigt die Zeiten ohne Umrechnung an (FE-UT-FMT-01). Die Tests sind von der Rechnerzeit unabhängig.
- (−) Nicht geeignet für Firmen mit mehreren Zeitzonen. Das ist hier nicht nötig.

## ADR-11 – Datensparsamkeit

**Kontext:** Gespräche enthalten personenbezogene Daten. Nach der DSGVO gelten Datenminimierung und
Speicherbegrenzung (Art. 5) sowie Datenschutz durch Technik (Art. 25).

**Entscheidung:**
- Der Gesprächsverlauf wird nur gespeichert, wenn ein Admin das einschaltet.
- Abgeschlossene Vorgänge werden nach 90 Tagen automatisch gelöscht.
- Die Statusseite zeigt keine Personendaten.
- Suche und Export nutzen keine Transkripte.

**Konsequenzen:**
- (+) Weniger Risiko bei Datenlecks.
- (−) Ältere Vorgänge sind nicht mehr auswertbar. Die Statistik umfasst daher höchstens 90 Tage.

## ADR-12 – Wissenssuche ohne Vektordatenbank

**Kontext:** Die Wissensbasis einer Werkstatt hat Dutzende Einträge, nicht Tausende. Die Antworten
müssen nachvollziehbar sein.

**Entscheidung:** Die Suche nutzt Schlüsselwörter mit Normalisierung (Umlaute, Füllwörter) und
gewichtet Titel und Schlüsselwörter höher (`knowledge_service`). Das Sprachmodell formuliert die
Antwort aus den Treffern.

**Alternativen:** Embeddings mit Vektorsuche (RAG). Dafür bräuchte man einen weiteren Dienst, die
Kosten wären höher und die Ergebnisse schwerer zu testen.

**Konsequenzen:**
- (+) Deterministisch und mit Unit-Tests abgesichert (UT-KB-*). Mitarbeitende steuern Treffer über die Schlüsselwörter.
- (−) Synonyme müssen als Schlüsselwörter gepflegt werden. Abgemildert durch US-40: eine feste Synonymliste (`knowledge_synonyms`) gilt für alle Einträge, zählt aber nur halb, damit sie die Reihenfolge zwischen passenden Einträgen nicht verschiebt; allgemeine Wörter wie „Preis“ fehlen absichtlich (sie holten im Test bei „Was kostet ein Zahnriemenwechsel?“ den Reifenpreis nach vorn). Fragen ohne Treffer lassen sich auf der Seite „KI-Qualität“ direkt als Eintrag oder Suchwort übernehmen.
- (−) Hörfehler der Spracherkennung („Zahnrimen“) fielen zunächst durch. Seit US-42 zwei Gegenmittel: Die Spracherkennung bekommt Fachbegriffe vorgegeben (`asr.keywords`), und die Suche lässt bei Wörtern ab 7 Buchstaben mit gleichem Anfangsbuchstaben genau einen abweichenden Buchstaben zu, gewichtet wie ein Synonym (50 %). Kürzere Wörter bleiben ausgenommen, weil dort Verwechslungen („Reifen“/„Reifer“) zu leicht falsche Preise liefern. Wortformen („Bremse“/„Bremsen“) deckt der Teilwort-Treffer (70 %) ab; ein Hörfehler mit zwei falschen Buchstaben („Ölwexel“) bleibt unerkannt.

---

## ADR-13 – Direktbuchung freigegebener Routineleistungen

**Kontext:** ADR-06 lässt jeden Termin von einem Mitarbeiter bestätigen. Für Routinearbeiten wie
Reifen- oder Ölwechsel ist das unnötig: Dauer und Material sind planbar, und Anrufende wollen sofort
Sicherheit. Gleichzeitig darf die KI keine Zusage geben, die die Werkstatt nicht halten kann.

**Entscheidung:** Die KI bucht verbindlich, wenn drei Bedingungen erfüllt sind:
1. Die Leistung ist in den Einstellungen freigegeben (`CompanySettings.auto_confirm_services`,
   Standard: Reifenwechsel und Ölwechsel).
2. Das gewählte Zeitfenster ist frei und reserviert.
3. Weder die Leistung noch die Notiz deuten auf ein Problem hin (z. B. Geräusch, Defekt, Unfall).

Die Prüfung liegt im Backend (`routine_services.is_auto_confirmable`, `appointment_service.auto_confirm_routine`),
nicht im Prompt. Seit US-39 kann die Werkstatt eigene Leistungen ergänzen (`custom_routine_services`). Damit
dabei keine zu weite Erkennung entsteht, gilt eine eigene Leistung nur als genannt, wenn alle Wörter ihres Namens
oder eines Suchworts vorkommen, und Namen mit Problem-Wörtern werden schon beim Speichern abgelehnt. Im Zweifel bleibt es eine Anfrage. Die KI erfährt das Ergebnis über das Feld `confirmed`
und sagt dem Anrufer nur, was im Ergebnis steht.

**Alternativen:**
- Feste Liste im Code: Die Werkstatt könnte den Umfang nicht selbst steuern.
- Entscheidung durch das Sprachmodell: nicht prüfbar und nicht testbar; Regeln gehören ins Backend (ADR-03).

**Konsequenzen:**
- (+) Sofortige Zusage für Routinearbeiten, weniger Arbeit im Dashboard. Abschalten mit einem Klick.
- (+) Dieselben Regeln wie bisher: Zustandsautomat, Reservierung, Doppelbuchungsschutz, Bestätigungsmail.
- (−) Die Erkennung arbeitet mit Wortstämmen. Ungewöhnliche Formulierungen führen zu einer Anfrage statt
  einer Buchung. Das ist die sichere Richtung.
- (−) Weitere Arbeiten, die nicht auf ein Problem hindeuten („Ölwechsel und Scheibenwischer“), werden mit
  gebucht. Die Werkstatt sieht sie im Termin.

## ADR-14 – Dunkelmodus über umgedeutete Farbvariablen

**Kontext:** Dashboard und Firmen-Webseite sollen einen dunklen Modus bekommen (US-31). Die Oberfläche
nutzt rund 700 Tailwind-Farbklassen in 34 Dateien (`bg-white`, `text-ink-700`, `border-ink-100` …).
Die Druckansicht (Tagesplan) soll hell bleiben.

**Entscheidung:** Tailwind 4 liest jede Farbe aus einer CSS-Variablen (`--color-ink-700` usw.).
Im Bereich `.app-theme` (Webseite, Dashboard, Login-Karte) werden diese Variablen bei `data-theme="dark"`
umgedeutet: Flächenfarben werden dunkel, Schriftfarben hell (`frontend/app/globals.css`). Flächen,
die schon im hellen Modus dunkel sind (Primär-Button, Begrüßungskasten, Tooltip, Seitenleiste),
tragen die Klasse `brand-surface`: Dort gilt die Palette des hellen Modus, nur das Blau wird etwas heller,
damit Buttons sich vom dunklen Grund abheben. Große dunkle Flächen der Webseite (Kopfbereiche, Fußzeile,
Anruf-Widget) tragen zusätzlich `brand-deep` und behalten ihr ursprüngliches Anthrazit. Ein kleines Skript im `<head>` setzt
`data-theme` vor dem ersten Zeichnen aus der gespeicherten Wahl oder der Systemeinstellung
(Vorgehen nach der Next.js-Anleitung „Preventing flash before hydration“). Die Regeln gelten nur
für `@media screen`. Alle Text-/Flächenpaare haben einen Kontrast von mindestens 4,5 : 1 (WCAG 2.1, 1.4.3).

**Alternativen:**
- `dark:`-Klassen an jeder Komponente: übliche Tailwind-Lösung, aber Hunderte zusätzliche Klassen
  und leicht zu vergessen, wenn neue Seiten entstehen.
- Bibliothek wie `next-themes`: zusätzliche Abhängigkeit für wenige Zeilen eigenen Code.
- Wahl serverseitig im Cookie: würde das statische Vorrendern aller Seiten verhindern.

**Konsequenzen:**
- (+) Neue Seiten sind ohne Zusatzaufwand dunkel-tauglich, solange sie die Projektfarben nutzen.
- (+) Der Druck bleibt unberührt; eine Wahl gilt für Webseite und Dashboard; keine neue Abhängigkeit.
- (−) Eine Farbe hat je nach Modus zwei Rollen. Wer eine neue dunkle Fläche mit weißer Schrift baut,
  muss `brand-surface` setzen, sonst kehrt sich die Fläche im Dunkelmodus um.
- (−) Farben außerhalb der Variablen (feste Hex-Werte) werden nicht umgedeutet. Die Illustrationen der
  Webseite bleiben deshalb hell; sie wirken im Dunkelmodus wie Bilder.

## ADR-15 – Kundentabelle mit fester Kundennummer, automatisch gepflegt

**Kontext:** Bisher war ein „Kunde“ keine eigene Tabelle: Suche und Kundenhistorie fassten Gespräche,
Terminanfragen und Rückrufwünsche über die normalisierte Telefonnummer zusammen (Datensparsamkeit).
Jetzt soll jeder Kunde eine feste Kundennummer bekommen und es soll eine Kundenübersicht mit Filtern
geben (US-32). Eine Nummer, die sich aus der Sortierung ergibt, wäre nicht fest: Sie würde sich ändern,
sobald ein älterer Kunde gelöscht wird.

**Entscheidung:** Neue Tabelle `customers` (eine Zeile je normalisierter Telefonnummer, mit Name und E-Mail
des letzten Kontakts). Die Kundennummer ist `K-` + (10000 + id); die id wird nie wiederverwendet
(`AUTOINCREMENT` in SQLite, Sequenz in PostgreSQL). Die Tabelle wird nicht von Hand gepflegt, sondern von
zwei SQLAlchemy-Ereignissen (`app/models/customer_sync.py`): Vor dem Schreiben legt `before_flush` zu jeder
neuen oder geänderten Telefonnummer den Kunden an bzw. aktualisiert Name und E-Mail; nach dem Schreiben
löscht `after_flush` Kunden, zu denen kein Kontakt mehr existiert. So greift die Regel überall – beim
Bot, im Dashboard, beim gesammelten Löschen und bei der Löschfrist –, ohne dass jeder Service daran denken
muss. Termin, Rückruf und Gespräch lesen die Nummer über eine reine Lese-Beziehung auf die Telefonnummer.
Die Migration übernimmt bestehende Kontakte in der Reihenfolge des ersten Kontakts.

**Alternativen:**
- Weiter ohne Tabelle, Nummer zur Laufzeit berechnen: keine feste Nummer (siehe Kontext).
- Fremdschlüssel `customer_id` in den drei Tabellen: sauberer, aber jede Stelle, die Kontakte anlegt oder
  die Telefonnummer ändert, müsste angepasst werden; ändert man nur die Nummer, bliebe der alte Bezug stehen.
- Kunden von Mitarbeitenden anlegen lassen: zusätzlicher Arbeitsschritt; Anrufer melden sich spontan.

**Konsequenzen:**
- (+) Feste, kurze Nummer für Rückfragen; Übersicht und Suche über drei gruppierte Abfragen statt je Kunde.
- (+) Keine Änderung an Bot-Werkzeugen oder Services; Datensparsamkeit bleibt: kein Kunde ohne Kontakt.
- (−) Die Ereignisse greifen nur bei Änderungen über die ORM-Sitzung. Massen-SQL (`update()`/`delete()`
  direkt auf den Tabellen) muss die Kundentabelle selbst berücksichtigen.
- (−) Gleiche Person mit zwei Telefonnummern ergibt zwei Kunden (wie bisher in der Kundenhistorie).

## ADR-16 – Regelbasierte Qualitätsprüfung aus protokollierten Werkzeug-Aufrufen

**Kontext:** Nach jedem KI-Gespräch soll das System bewerten, ob das Anliegen erkannt, passend
geantwortet und ein Termin korrekt aufgenommen wurde, ob Mitarbeitende übernehmen mussten und ob die
Wissensbasis ausreichte (US-33). Bisher wurde nur das Ergebnis gespeichert (Zusammenfassung, Anfragen),
nicht, was die KI im Gespräch versucht hat. Der Gesprächsverlauf wird aus Datenschutzgründen
standardmäßig nicht gespeichert.

**Entscheidung:** Jeder Aufruf eines Bot-Werkzeugs wird in `conversation_tool_calls` mitgeschrieben
(Werkzeug, Erfolg, bei der Wissenssuche die Frage, bei Fehlern der Fehlercode – keine Namen oder
Telefonnummern). Das geschieht an einer Stelle, in `execute_tool`, und gilt damit für alle Werkzeuge
und Kanäle. `quality_service.evaluate` leitet daraus und aus den entstandenen Vorgängen mit festen
Regeln die fünf Prüfpunkte ab, z. B. „Wissensbasis ausreichend“ = jede Wissenssuche hatte einen Treffer,
„Termin korrekt aufgenommen“ = bei einem Terminwunsch ist eine Terminanfrage entstanden. Die Bewertung
wird beim Lesen berechnet, nicht gespeichert; geänderte Regeln wirken so auch auf ältere Gespräche.
Das Protokoll wird mit dem Gespräch gelöscht (auch durch die Löschfrist).

**Alternativen:**
- Bewertung durch ein Sprachmodell („LLM als Gutachter“) anhand des Verlaufs: kann auch Tonfall und
  Richtigkeit der Antwort beurteilen, braucht aber den gespeicherten Verlauf, kostet je Gespräch und ist
  nicht reproduzierbar; schwer automatisiert zu testen.
- Auswertung der Gesprächsdaten des Sprachanbieters (ElevenLabs): bindet die Prüfung an einen Anbieter
  (widerspricht NFR-09 Austauschbarkeit).
- Bewertung beim Gesprächsende speichern: schneller beim Lesen, aber veraltet, sobald sich Regeln oder
  Vorgänge ändern.

**Konsequenzen:**
- (+) Keine Zusatzkosten, nachvollziehbare Begründung je Prüfpunkt, vollständig automatisiert testbar.
- (+) Wissenslücken werden als konkrete Fragen sichtbar und lassen sich gezielt in der Wissensbasis ergänzen.
- (−) Ob eine Antwort inhaltlich richtig formuliert war, prüft die Regel nicht – nur, ob sie aus der
  Wissensbasis belegt ist. Das bleibt Aufgabe der manuellen Gesprächstests.
- (−) Gespräche vor Einführung der Prüfung haben kein Protokoll; diese Punkte stehen dort auf „Unbekannt“.

## ADR-17 – Gesprächsstatus folgt automatisch den daraus entstandenen Anfragen

**Kontext:** Ein Gespräch bleibt „offen“, solange daraus eine unbestätigte Terminanfrage oder ein offener
Rückrufwunsch entstanden ist (DEF-011). Im Team-Test wurden in einem Anruf zwei Termine vereinbart: ein
Reifenwechsel direkt gebucht, eine Inspektion nur angefragt. Nachdem ein Mitarbeiter die Inspektion
bestätigt hatte, blieb das Gespräch trotzdem „offen“ und musste zusätzlich von Hand erledigt werden. Die
Liste der offenen Gespräche zeigte damit Arbeit an, die es nicht mehr gab (US-38).

**Entscheidung:** Ein SQLAlchemy-Ereignis `before_flush` (`app/models/conversation_sync.py`) prüft bei jeder
neuen, gelöschten oder im Status geänderten Anfrage das zugehörige Gespräch. Sind alle Anfragen
abgeschlossen (Termin bestätigt ohne offenen Änderungswunsch, erledigt, abgelehnt oder abgesagt; Rückruf
erledigt), wird ein offenes Gespräch „erledigt“; ist wieder eine offen, wird ein erledigtes Gespräch „offen“.
Laufende Gespräche bleiben unberührt, Gespräche ohne Anfragen ebenso. Notizen und Markierungen lösen nichts
aus. Wie bei ADR-15 gilt die Regel so für Dashboard, Statusseite, Kalender, Tagesplan und Sprach-KI.

**Alternativen:**
- Aufruf in jedem Service, der den Status einer Anfrage ändert: mindestens acht Stellen, eine vergessene
  Stelle fällt erst im Betrieb auf.
- Status nur in der Anzeige berechnen: Filter, Zähler, Löschen erledigter Gespräche und Statistik arbeiten
  mit dem gespeicherten Status und müssten alle mitgeändert werden.
- Weiter von Hand erledigen: einfach, aber genau der Mehraufwand aus dem Kontext.

**Konsequenzen:**
- (+) „Offen“ zeigt nur noch Gespräche, bei denen wirklich etwas zu tun ist.
- (+) Ein späterer Änderungswunsch des Kunden öffnet das Gespräch wieder, damit er nicht übersehen wird.
- (−) Hat ein Mitarbeiter ein Gespräch bewusst von Hand erledigt, obwohl eine Anfrage noch offen war, öffnet
  die nächste Statusänderung dieser Anfrage es wieder.
- (−) Wie bei ADR-15 greift die Regel nur bei Änderungen über die ORM-Sitzung, nicht bei Massen-SQL.

## ADR-18 – „Erledigt“ nur durch Admins zurücknehmbar; Aktivitäten-Übersicht ohne Kennzahlen je Person

**Kontext:** Terminanfragen sind nach „erledigt“, „abgelehnt“ oder „storniert“ schon endgültig
(`ALLOWED_TRANSITIONS`). Rückrufwünsche ließen sich dagegen von jedem zurück auf „offen“ setzen; ein
Fehlklick machte erledigte Arbeit wieder sichtbar und öffnete über ADR-17 auch das Gespräch. Außerdem wollte
das Team sehen, wer was bestätigt oder erledigt hat. Der Verlauf („wer hat was wann“) wurde bereits
gespeichert, war aber nur einzeln im Vorgang sichtbar (US-41).

**Entscheidung:** „Erledigt“ ist für Mitarbeitende endgültig; nur Admins können einen Rückruf wieder öffnen,
der Verlauf vermerkt das als „Wieder geöffnet“. Die Prüfung sitzt im Service (`update_callback(may_reopen)`),
das Dashboard blendet die Auswahl nur zusätzlich aus. Eine Seite „Aktivitäten“ zeigt den vorhandenen Verlauf
über alle Vorgänge, nur für Admins (`AdminUser`), mit Filter nach Person, Art und Zeitraum, höchstens 300
Einträge je Abruf. Sie zeigt bewusst keine Zählungen, Ranglisten oder Diagramme je Person.

**Alternativen:**
- Harte Sperre auch für Admins: ein Versehen ließe sich nie korrigieren, der Vorgang bliebe falsch.
- Wiederöffnen für alle, nur mit Pflicht-Begründung: schützt nicht vor dem Fehlklick, nur vor dem Vergessen.
- Kennzahlen je Mitarbeiter (erledigte Vorgänge, Reaktionszeit): wäre eine technische Leistungs- und
  Verhaltenskontrolle; in einem Betrieb mit Betriebsrat ist dafür dessen Zustimmung nötig
  (§ 87 Abs. 1 Nr. 6 BetrVG), und nach DSGVO braucht es einen klaren Zweck. Für das Nachvollziehen eines
  Vorgangs ist das nicht nötig.

**Konsequenzen:**
- (+) Erledigte Rückrufe bleiben erledigt; ein Fehler ist trotzdem korrigierbar und nachvollziehbar.
- (+) Kein neues Datenmodell: dieselben Verlaufseinträge, dieselbe Löschfrist (90 Tage).
- (−) Der Verlauf speichert Namen als Text, keine Benutzer-ID: Nach einer Umbenennung stehen ältere Einträge
  unter dem alten Namen.
- (−) Gespräche haben keinen eigenen Verlauf; ihr Status folgt den Anfragen (ADR-17).

## ADR-19 – Bot markiert dringende Anrufe, abgesichert durch feste Wortmuster

**Kontext:** Markierungen (US-37) setzten bisher nur Mitarbeitende. Ein Anruf „Auto springt nicht an“
landete deshalb ohne Kennzeichen zwischen Routineanfragen und fiel erst beim Durchlesen auf (US-43).

**Entscheidung:** Die Werkzeuge `create_appointment_request`, `create_callback_request` und
`save_conversation_summary` haben ein optionales Feld `urgency` mit genau zwei Werten: `dringend` und
`unfall_versicherung`. Unabhängig davon prüft `services/urgency.py` die Texte des Vorgangs auf feste
Wortmuster. Gesetzt wird, was eine der beiden Quellen meldet; Unfall/Versicherung geht vor. Der Bot
markiert die neue Anfrage und das Gespräch, eine Markierung von Mitarbeitenden am Gespräch bleibt. Der
Verlauf vermerkt „Markierung gesetzt“ mit „KI-Assistent“.

**Alternativen:**
- Nur die KI entscheiden lassen: hängt davon ab, dass das Modell das Feld ausfüllt; nicht testbar.
- Nur Wortmuster: übersieht Umschreibungen („der Motor macht gar nichts mehr“), die die KI erkennt.
- Alle vier Markierungen für den Bot: „Wartet auf Teile“ und „Rückfrage beim Kunden“ kann er am Telefon
  nicht wissen.

**Konsequenzen:**
- (+) Dringende Fälle erscheinen sofort in der Seitenleiste; die Wortmuster sind mit Unit-Tests abgesichert,
  auch gegen ähnlich aussehende Wörter („unfallfrei“, „Verbrauch“, „Zeitspanne“).
- (−) Eine falsche Markierung ist möglich; Mitarbeitende entfernen sie mit einem Klick, der Verlauf zeigt,
  dass sie vom Bot kam.
- (−) Neue Werkzeugfelder und Prompt müssen mit `sync_prompt.py` zu ElevenLabs übertragen werden.

## ADR-20 – Neues Erscheinungsbild „Graphit & Sand“, dunkel als Standard

**Kontext:** Die Webseite war eine Werkstatt-Seite mit Anthrazit und Signalfarbe, fetter Schrift und
Zeichnungen. Für die Abgabe sollte sie hochwertiger und ruhiger wirken, Webseite und Dashboard sollten
gleich aussehen. Zwischenstände mit kräftigen Neonfarben und Effekten am Mauszeiger hat das Team verworfen,
weil sie zu unruhig wirkten.

**Entscheidung:** Ein einheitliches dunkles Erscheinungsbild für Webseite, Login und Dashboard:
- Farben: Graphit (`#121212`) als Grund, warmes Sand (`#c8b79e`, `#d4c4ab`) als einzige Akzentfarbe.
  Die Variablen behalten ihre Namen (`ink-*`, `rust-*`), nur ihre Werte sind neu (`frontend/app/globals.css`).
  Fehler- und Löschzustände bleiben rot, damit sie sich vom Akzent unterscheiden.
- Schrift: dünne, schmale Überschriften (Antonio), Fließtext in Manrope, beide über `next/font`
  selbst ausgeliefert (keine Anfrage des Browsers an Google).
- Knöpfe eckig mit feiner Linie und gesperrten Großbuchstaben (`btn-solid`, `btn-line`, `btn-line-light`).
- Fotos statt Zeichnungen: KI-generierte Bilder (Runway), warm schwarz-weiß getönt (`photo-tone`);
  Herkunft steht in `frontend/public/*/README.md`.
- Bewegung nur beim Scrollen (Szenenwechsel, Wort-für-Wort-Einblendung, Zähler); keine Effekte am
  Mauszeiger. Bei `prefers-reduced-motion` entfällt jede Bewegung.
- Ohne gespeicherte Wahl startet die Oberfläche dunkel (`frontend/lib/theme.ts`); der helle Modus
  bleibt über den Schalter erreichbar und wird gespeichert.

**Alternativen:**
- Altes Erscheinungsbild behalten: funktioniert, wirkte aber weniger hochwertig.
- Neon-Farben mit Effekten am Mauszeiger (Zwischenstand): zu unruhig, auf Touch-Geräten wirkungslos.
- Fremde Komponentenbibliothek: zusätzliche Abhängigkeit, der Umbau ging über die vorhandenen Variablen.

**Konsequenzen:**
- (+) Webseite und Dashboard sehen gleich aus; die Umstellung betraf nur Variablen und Klassen, keine Logik.
  Alle Unit-, Komponenten- und E2E-Tests liefen danach unverändert durch.
- (+) Kontrast weiter mindestens 4,5 : 1 (gemessen u. a. Fließtext hell 6,8 : 1, dunkel 6,9 : 1,
  Akzent auf Weiß 6,0 : 1).
- (−) Die Variablennamen `rust-*` passen nicht mehr zur Farbe; sie wurden bewusst nicht umbenannt,
  um nicht Hunderte Klassen zu ändern.
- (−) Die Fotos (rund 1 MB) machen die erste Ladezeit etwas länger; `next/image` liefert passende Größen.

## Literatur

- Bass, L., Clements, P., Kazman, R. (2021): *Software Architecture in Practice*, 4. Aufl., Addison-Wesley.
- Buschmann, F., Meunier, R., Rohnert, H., Sommerlad, P., Stal, M. (1996): *Pattern-Oriented Software Architecture, Vol. 1*, Wiley.
- Feathers, M. (2004): *Working Effectively with Legacy Code*, Prentice Hall.
- Fowler, M. (2002): *Patterns of Enterprise Application Architecture*, Addison-Wesley.
- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994): *Design Patterns*, Addison-Wesley.
- Hunt, A., Thomas, D. (1999): *The Pragmatic Programmer*, Addison-Wesley.
- Martin, R. C. (2017): *Clean Architecture*, Prentice Hall.
- Nygard, M. (2011): „Documenting Architecture Decisions“, https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- OWASP Foundation (2019): *Application Security Verification Standard 4.0*.
- Parnas, D. L. (1972): „On the Criteria To Be Used in Decomposing Systems into Modules“, *Communications of the ACM* 15(12).
- Saltzer, J. H., Schroeder, M. D. (1975): „The Protection of Information in Computer Systems“, *Proceedings of the IEEE* 63(9).
- Jones, M., Bradley, J., Sakimura, N. (2015): RFC 7519 „JSON Web Token (JWT)“, IETF.
- Verordnung (EU) 2016/679 (DSGVO), Art. 5, 25; Verordnung (EU) 2024/1689 (KI-Verordnung), Art. 50.
- W3C (2018): *Web Content Accessibility Guidelines (WCAG) 2.1*, Erfolgskriterium 1.4.3 „Kontrast (Minimum)“.
