# Projektmanagement und Reflexion

**Projekt:** KI-Rufbot · **Stand:** 10.12.2026
**Autorinnen/Autoren:** _(Team trägt Namen und Anteile in % ein)_
**Bezug:** PR-20 bis PR-28, PR-34 (Aufgabenstellung), Bewertungskategorie „Management“

> **Lesehinweis für das Team:** Abschnitte mit ⚑ kann nur das Team ausfüllen: Rollen, Board,
> Aufwände, Reflexion, Feedback. Alles andere ist aus dem Repository belegt. Bitte nichts eintragen,
> was nicht stattgefunden hat. Ehrliche Lücken mit Begründung sind besser als geschönte Angaben.

**Inhalt**
1. Team und Rollen · 2. Lebenszyklusmodell und Praktiken · 3. Planung und Verlauf ·
4. Konfigurations- und Änderungsmanagement · 5. Projektstatistik · 6. Risiken ·
7. Probleme und Lösungen · 8. Entscheidungen mit Literatur · 9. Reflexion (Post-Mortem) · 10. Literatur

---

## 1. Team und Rollen ⚑

| Person | Hauptrolle | Weitere Rollen | Git-Name |
|---|---|---|---|
| Tom | ⚑ | ⚑ | tk13337 |
| Mohammad | ⚑ | ⚑ | ⚑ |
| Akram | ⚑ | ⚑ | ⚑ |

Rollen laut Kursbeschreibung: Requirements, Architektur, Implementierung, Qualitätssicherung, Management.

**Begründung der Verteilung:** ⚑ (z. B. Vorkenntnisse, Interessen)

## 2. Lebenszyklusmodell und Praktiken

### 2.1 Modell ⚑

_Das Team trägt das tatsächlich verwendete Modell ein. Aus dem Repository erkennbar ist:_
- Es gab **Inkremente mit lauffähigen Ständen**: Backend mit Tests (02.12.), Sprach-KI (02.12.),
  Online-Betrieb (02.12.), Webseite und Benachrichtigungen (08.12.), Selbstbedienung, Statistik,
  Suche und Verlauf (09.12.).
- Nach jedem Inkrement folgten Tests mit Rückmeldung aus der Nutzung (MT-VOICE-01 → DEF-010/011;
  Team-Rückmeldungen → DEF-012, DEF-013, DEF-016).

Das passt zu einem **iterativ-inkrementellen Vorgehen** mit Elementen aus Scrum bzw. Kanban (Sommerville
2016, Kap. 3; Schwaber & Sutherland 2020). **Begründung:** Die Anforderungen an die Sprach-KI waren am
Anfang unsicher. Erst das echte Gespräch hat gezeigt, wie sich der Agent verhält (DEF-010, DEF-011).
Kurze Zyklen mit Feedback sind dafür besser geeignet als ein Wasserfall-Plan.

⚑ Sprintlänge / Takt, Meetings (wann, wie oft), wer priorisiert.

### 2.2 Praktiken und wo sie sichtbar sind

| Praktik | Begründung | Nachweis im Repository |
|---|---|---|
| Versionsverwaltung mit Git/GitHub | Nachvollziehbarkeit „wer, wann, was“ (PR-20) | Historie, [PROJECT_STATISTICS.md](PROJECT_STATISTICS.md) |
| Continuous Integration | Fehler früh finden; „es läuft bei mir“ vermeiden (Fowler 2006) | `.github/workflows/ci.yml`; DEF-023 durch CI gefunden |
| Automatisierte Tests auf mehreren Ebenen | Regressionen verhindern (Testpyramide, Cohn 2009) | [TESTING.md](../testing/TESTING.md): 316 automatisierte Tests |
| Regressionstest je Fehler | Fehler kommen nicht wieder | DEFECT_LOG: Spalte „Nachtest“ |
| Fehlerprotokoll | Fehler mit Ursache und Lösung dokumentieren (PR-18/19) | [DEFECT_LOG.md](../testing/DEFECT_LOG.md), 23 Einträge |
| Coding-Standards, automatisch geprüft | Einheitlicher, lesbarer Code (PR-14) | [CODING_GUIDELINES.md](../CODING_GUIDELINES.md), ruff/ESLint/Prettier in CI |
| Architekturentscheidungen als ADR | Begründungen bleiben erhalten (Nygard 2011) | [DECISIONS.md](../architecture/DECISIONS.md) |
| Reviews mit Checklisten | Fehler finden, die Tests nicht finden (Fagan 1976) | [REVIEW_GUIDELINES.md](../testing/REVIEW_GUIDELINES.md), [REVIEW_LOG.md](../testing/REVIEW_LOG.md) |
| Definition of Done ⚑ | Gemeinsames Verständnis von „fertig“ | Vorschlag unten |
| Board / Ticket-System ⚑ | Fortschritt sichtbar (PR-22) | ⚑ Link zum GitHub Project / Trello |

**Vorschlag Definition of Done** (vom Team zu bestätigen oder anzupassen):
1. Anforderung mit ID und Akzeptanzkriterien vorhanden.
2. Code folgt den Coding-Standards, und Lint, Format und Typen sind grün.
3. Tests mit ID sind geschrieben, und alle Tests laufen grün in CI.
4. Docstrings und Dokumentation sind aktualisiert, die Traceability-Matrix ist ergänzt.
5. Review nach Checkliste C ist durchgeführt.
6. Die Funktion ist online deployt und dort kurz geprüft.

## 3. Planung und Verlauf

### 3.1 Meilensteine (Vorgabe der Kursbeschreibung)

| Datum | Meilenstein | Ergebnis |
|---|---|---|
| 30.09. | P1 Idee und Team | ⚑ |
| 14.10. | P2 Anforderungen, erstes Feedback | ⚑ |
| 28.10. | P3 Architektur, Prototyp | ⚑ |
| 11.11. | P4 Implementierung, Feedback-Runde | ⚑ |
| 25.11. | P5 Qualität und Tests | ⚑ |
| 09.12. | P6 Nutzertests, Reifegrad | Lauffähige Online-Version (https://ki-rufbot.vercel.app); Nutzertests ⚑ |
| 16.12. | P7 Demo und Abgabe | geplant |

### 3.2 Inkremente laut Repository

| Datum | Inkrement | Commits | Ergebnis |
|---|---|---|---|
| 02.12. | Backend, Datenmodell, API, Bot-Tools, Tests | `8851f32` | 98 Backend-Tests, erste Testrunde mit 9 Fehlschlägen → DEF-001..004 |
| 02.12. | Sprach-KI und Dashboard | `b404ca0`, `b394181`, `be5d899`, `8700849` | Erstes echtes Gespräch (MT-VOICE-01) → DEF-008..011 |
| 02.12. | Online-Betrieb | `8cbd7a6`, `6f24977`, `0d58162` | Vercel + Neon |
| 08.12. | Stabilisierung Sprach-KI, Webseite, E-Mails | `5948ab2` … `5c220a1` | DEF-012..015 |
| 09.12. | Selbstbedienung, Datenschutz, Statistik, Benutzer, Export, Suche, Verlauf | `c2fa055` … `0a2c313` | 204 + 54 + 12 Tests |
| 09.12. | Doku, Coding-Standards, CI | `cb3a9b2`, `b8f502b` | CI grün |
| 10.12. | Abgabedokumente | `5b6f0c0`, `7333441` | Anforderungen, Architektur, Tests, Management |
| 10.12. | Direktbuchung, Reifengrößen, Tagesfilter, Löschen, Abhaken | `eeb8e81` … `295e300` | 229 + 54 + 15 Tests |
| 10.12. | Dunkelmodus, Kundenübersicht, KI-Qualitätsprüfung | `4af3833` … `1680576` | 238 + 62 + 15 Tests, CI grün |

### 3.3 Planabweichungen ⚑

_Wo wich der Verlauf vom Plan ab, und wie wurde der Plan angepasst?_ Belegbar ist:
- Die Commits sind auf wenige Tage konzentriert (siehe Statistik). ⚑ Ursache, z. B. Arbeit lokal oder
  in einem anderen Repository, Prototypen vor dem 02.12.
- Echte Telefonnummer gestrichen, stattdessen Web-Anruf (ADR-04, Kosten).
- Die Nutzertests (geplant 02.12.) ⚑.

### 3.4 Aufwand je Person und Tätigkeit ⚑ (PR-23)

| Person | Anforderungen | Architektur | Implementierung | Test/QA | Management | Präsentationen | Summe (h) |
|---|---|---|---|---|---|---|---|
| Tom | | | | | | | |
| Mohammad | | | | | | | |
| Akram | | | | | | | |

## 4. Konfigurations- und Änderungsmanagement

- **Repository:** github.com/tk13337/Hochschulprojekt-KI-Rufbot, Branch `main`.
- **Commit-Nachrichten:** englisch, im Imperativ, ein Thema je Commit, mit Fehler-ID bei Korrekturen
  (z. B. „Fix crash when ending a voice conversation (DEF-012)“).
- **Schutz vor Geheimnissen:** `.env` steht in `.gitignore`, Beispielwerte liegen in `.env.example`.
  Schlüssel liegen nur in den Umgebungsvariablen von Vercel.
- **Datenbankänderungen:** nur über Alembic-Migrationen. Online werden sie vor dem Deploy mit
  `scripts/migrate_remote_db.ps1` ausgeführt.
- **Releases:** jeder Stand auf `main` mit grüner CI ist deploybar. Das Deployment läuft über die
  Vercel-CLI ([DEPLOYMENT.md](../DEPLOYMENT.md)).

## 5. Projektstatistik

Automatisch erzeugt: [PROJECT_STATISTICS.md](PROJECT_STATISTICS.md) (`python scripts/git_stats.py`).
Die Statistik zeigt Commits und Zeilen je Person, den Verlauf je Tag, die Bereiche, die Art der
Commits und die Hauptbeitragenden je Datei.

**Ehrliche Einordnung:** Laut Git stammen alle 35 Commits von einem Konto (tk13337) an 4 Tagen. Die
Kursbeschreibung verlangt kontinuierliche Commits, die auf das Team verteilt sind (PR-21). ⚑ Das Team
erklärt hier, wie die Arbeit tatsächlich verteilt war, z. B. Pair-Programming, Präsentationen,
Feedback-Gespräche, Tests und Recherche. Es legt auch fest, was es bis zur Abgabe noch ändert (eigene
Commits aller Mitglieder).

| Kennzahl | Wert (10.12.2026) |
|---|---|
| Commits | 35 |
| Zeilen Code und Doku (ohne generierte Dateien) | ca. 31 000 hinzugefügt |
| Automatisierte Tests | 316 (239 Backend, 62 Frontend, 15 Browser) |
| Testabdeckung Backend | 95 % |
| Dokumentierte Fehler | 23, alle behoben |
| Architekturentscheidungen | 16 ADR |
| User Stories / NFR | 33 / 10 |

## 6. Risiken

| ID | Risiko | Wahrscheinlichkeit | Auswirkung | Maßnahme | Stand |
|---|---|---|---|---|---|
| R-01 | Guthaben der Sprach-KI ist bei der Demo aufgebraucht | mittel | hoch | Verständliche Meldung (DEF-013); Guthaben vor P7 prüfen ⚑; Dashboard funktioniert auch ohne KI | offen |
| R-02 | KI erfindet Auskünfte | mittel | hoch | Tools liefern nur Daten aus der Wissensbasis; Systemprompt; AT-06 | reduziert |
| R-03 | Doppelbuchungen | niedrig | mittel | Reservierung + Konfliktprüfung (CT-APPT-03) | erledigt |
| R-04 | API-Schlüssel gelangt ins Repository oder in den Browser | niedrig | hoch | `.gitignore`, Prüfung vor jedem Push, Test CT-SET-04/CT-VOICE-04 | erledigt |
| R-05 | Missbrauch des öffentlichen Gesprächsstarts (Kosten) | mittel | mittel | Rate-Limit (ADR-09), Limit bei ElevenLabs | reduziert |
| R-06 | Ungleich verteilte Beiträge im Team sichtbar in Git | hoch | hoch (Bewertung) | ⚑ | offen |
| R-07 | Kostenloser Tarif von Vercel/Neon ändert sich | niedrig | mittel | Lokaler Betrieb dokumentiert (README) | akzeptiert |

## 7. Probleme und Lösungen

Technische Fehler stehen ausführlich im [DEFECT_LOG.md](../testing/DEFECT_LOG.md). Hier stehen die
Probleme, die den **Projektablauf** betroffen haben:

| Nr. | Problem | Ursache | Lösung | Beleg |
|---|---|---|---|---|
| P-01 | Erster Testlauf mit 9 Fehlschlägen | Tests und Code gleichzeitig geschrieben, Annahmen nicht abgeglichen | Fehler einzeln analysiert und dokumentiert; seitdem bekommt jeder Fehler einen Regressionstest | DEF-001..004 |
| P-02 | Sprach-KI verhielt sich im echten Gespräch anders als erwartet (Gespräch blieb offen, Bot meldete „erledigt“ trotz offenem Rückruf) | Verhalten des Agenten lässt sich nur im echten Gespräch beobachten | Manuelle Gesprächstests eingeführt (MANUAL_TEST_LOG); Regeln ins Backend verlagert statt in den Prompt | DEF-010, DEF-011, AT-09, AT-10 |
| P-03 | Gespräche brachen online ab bzw. legten sofort auf | Fehler beim Beenden; aufgebrauchtes Guthaben ohne Erklärung | Absturz behoben; Trennungsgründe übersetzt | DEF-012, DEF-013 |
| P-04 | Tests verschickten fast echte E-Mails | Lokale `.env` mit echtem Schlüssel wurde in Tests gelesen | Testumgebung leert alle Schlüssel; eigener Test | DEF-015, UT-ISO-01 |
| P-05 | Neuregistrierung von Mitarbeitenden funktionierte nicht richtig | Rückmeldung aus dem Team | Benutzerverwaltung neu gebaut, E2E-Test | DEF-016, E2E-06 |
| P-06 | CI rot, obwohl lokal alles grün war | Rechnerzeit UTC statt Berlin; Typen von Next.js fehlten | `now_local()` in Tests; `next typegen` vor `tsc` | DEF-023 |
| P-07 | Online-Datenbank muss vor dem Code aktualisiert werden | Serverless-Deploy führt keine Migrationen aus | Skript `migrate_remote_db.ps1`; Reihenfolge in DEPLOYMENT.md | DEPLOYMENT.md |
| P-08 | Commits auf wenige Tage und eine Person konzentriert | ⚑ | ⚑ | PROJECT_STATISTICS.md |

## 8. Entscheidungen mit Literatur

Technische Entscheidungen mit Alternativen und Quellen: [DECISIONS.md](../architecture/DECISIONS.md).
Prozessentscheidungen:

| Entscheidung | Begründung | Quelle |
|---|---|---|
| Iterativ-inkrementell statt Wasserfall | Unsichere Anforderungen an die KI, frühes Feedback nötig | Sommerville 2016, Kap. 2–3; Beck et al. 2001 |
| Testpyramide | Viele schnelle Unit-Tests, wenige langsame E2E-Tests | Cohn 2009 |
| Continuous Integration | Integrationsfehler sofort sichtbar | Fowler 2006 |
| Checklisten-Reviews | Inspektionen finden Fehler früh und günstig | Fagan 1976 |
| ADRs | Begründungen bleiben nachvollziehbar | Nygard 2011 |
| MoSCoW-Priorisierung | Klare Muss-/Kann-Grenze bei fester Deadline | Clegg & Barker 1994 (DSDM) |
| User Stories mit Akzeptanzkriterien | Testbare, nutzerzentrierte Anforderungen | Cohn 2004 |

## 9. Reflexion (Post-Mortem) ⚑

_Vom Team gemeinsam zu schreiben, z. B. in einer Retrospektive nach P7:_

| Frage | Antwort |
|---|---|
| Was lief gut? | ⚑ |
| Was lief schlecht? | ⚑ |
| Was würden wir beim nächsten Projekt anders machen? | ⚑ |
| Welche Praktiken haben sich bewährt, welche nicht? | ⚑ |
| Wie gut passte die Schätzung zum tatsächlichen Aufwand? | ⚑ |

Anregungen aus den Daten: Die Fehler wurden vor allem durch echte Nutzung gefunden (DEF-010..013,
DEF-016), nicht durch die Planung. Die CI hat Fehler gezeigt, die lokal nicht auffielen (DEF-023). Die
Commits waren stark konzentriert (Abschnitt 5).

## 10. Literatur

- Beck, K. et al. (2001): *Manifesto for Agile Software Development*, https://agilemanifesto.org
- Clegg, D., Barker, R. (1994): *Case Method Fast-Track: A RAD Approach*, Addison-Wesley (MoSCoW).
- Cohn, M. (2004): *User Stories Applied*, Addison-Wesley.
- Cohn, M. (2009): *Succeeding with Agile*, Addison-Wesley (Testpyramide).
- Fagan, M. E. (1976): „Design and Code Inspections to Reduce Errors in Program Development“, *IBM Systems Journal* 15(3).
- Fowler, M. (2006): „Continuous Integration“, https://martinfowler.com/articles/continuousIntegration.html
- Nygard, M. (2011): „Documenting Architecture Decisions“.
- Schwaber, K., Sutherland, J. (2020): *The Scrum Guide*, https://scrumguides.org
- Sommerville, I. (2016): *Software Engineering*, 10. Aufl., Pearson.
- Weitere technische Quellen: [DECISIONS.md – Literatur](../architecture/DECISIONS.md#literatur).
