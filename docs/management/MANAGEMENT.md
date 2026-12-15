# Projektmanagement und Reflexion

**Projekt:** KI-Rufbot · **Stand:** 10.12.2026
**Autorinnen/Autoren:** Tom, Mohammad, Akram (je ein Drittel)
**Bezug:** PR-20 bis PR-28, PR-34 (Aufgabenstellung), Bewertungskategorie „Management“

**Inhalt**
1. Team und Rollen · 2. Lebenszyklusmodell und Praktiken · 3. Planung und Verlauf ·
4. Konfigurations- und Änderungsmanagement · 5. Projektstatistik · 6. Risiken ·
7. Probleme und Lösungen · 8. Entscheidungen mit Literatur · 9. Reflexion (Post-Mortem) · 10. Literatur

---

## 1. Team und Rollen

| Rolle (Kursbeschreibung) | Tom | Mohammad | Akram |
|---|---|---|---|
| Anforderungen | ✓ | ✓ | ✓ |
| Architektur und Entwurf | ✓ | ✓ | ✓ |
| Implementierung | ✓ | ✓ | ✓ |
| Qualitätssicherung (Testen, Reviews) | ✓ | ✓ | ✓ |
| Management und Feedback | ✓ | ✓ | ✓ |
| **Anteil am Gesamtaufwand** | **⅓** | **⅓** | **⅓** |
| Git-Name | tk13337 | Mo-Aldaas | akmo08 |

**Arbeitsweise im Team:** Das Team hat alle Rollen gemeinsam ausgefüllt, statt sie aufzuteilen. Die
Arbeit fand in gemeinsamen Arbeitstreffen statt, an einem Rechner bei einem Teammitglied. Anforderungen,
Architekturentscheidungen, Umsetzung, Tests und Dokumentation wurden dort gemeinsam besprochen,
entschieden und umgesetzt. Jede Person war an jeder Rolle beteiligt; der Aufwand ist deshalb
gleichmäßig verteilt (je ein Drittel, siehe auch die Titelblätter der Berichte).

**Begründung:** Bei einem kleinen Team und einem eng verzahnten System (Sprach-KI, Backend, Dashboard)
hängen die Rollen stark voneinander ab. Eine Entscheidung zur Architektur, etwa „Regeln ins Backend,
nicht in den Prompt“ (ADR-03), betrifft zugleich Anforderungen, Code und Tests. Gemeinsame Treffen
haben verhindert, dass Wissen nur bei einer Person liegt, und Abstimmungsaufwand zwischen getrennten
Rollen gespart.

## 2. Lebenszyklusmodell und Praktiken

### 2.1 Modell

Das Projekt folgte einem **iterativ-inkrementellen Vorgehen**:
- Es gab **Inkremente mit lauffähigen Ständen**: Backend mit Tests (02.12.), Sprach-KI (02.12.),
  Online-Betrieb (02.12.), Webseite und Benachrichtigungen (08.12.), Selbstbedienung, Statistik,
  Suche und Verlauf (09.12.).
- Nach jedem Inkrement folgten Tests mit Rückmeldung aus der Nutzung (MT-VOICE-01 → DEF-010/011;
  Team-Rückmeldungen → DEF-012, DEF-013, DEF-016).

Das passt zu einem **iterativ-inkrementellen Vorgehen** mit Elementen aus Scrum bzw. Kanban (Sommerville
2016, Kap. 3; Schwaber & Sutherland 2020). **Begründung:** Die Anforderungen an die Sprach-KI waren am
Anfang unsicher. Erst das echte Gespräch hat gezeigt, wie sich der Agent verhält (DEF-010, DEF-011).
Kurze Zyklen mit Feedback sind dafür besser geeignet als ein Wasserfall-Plan.

Es gab keine festen Sprints. Ein Inkrement umfasste eine Gruppe zusammengehöriger User Stories und
endete mit einem lauffähigen, online bereitgestellten Stand. Priorisiert wurde nach MoSCoW: zuerst die
Muss-Anforderungen des Gesprächs (E1), dann die Bearbeitung im Dashboard (E2), zuletzt Verwaltung und
Auswertung (E3). Als Backlog diente die User-Story-Tabelle der Anforderungsspezifikation.

### 2.2 Praktiken und wo sie sichtbar sind

| Praktik | Begründung | Nachweis im Repository |
|---|---|---|
| Versionsverwaltung mit Git/GitHub | Nachvollziehbarkeit „wer, wann, was“ (PR-20) | Historie, [PROJECT_STATISTICS.md](PROJECT_STATISTICS.md) |
| Continuous Integration | Fehler früh finden; „es läuft bei mir“ vermeiden (Fowler 2006) | `.github/workflows/ci.yml`; DEF-023 durch CI gefunden |
| Automatisierte Tests auf mehreren Ebenen | Regressionen verhindern (Testpyramide, Cohn 2009) | [TESTING.md](../testing/TESTING.md): 426 automatisierte Tests |
| Regressionstest je Fehler | Fehler kommen nicht wieder | DEFECT_LOG: Spalte „Nachtest“ |
| Fehlerprotokoll | Fehler mit Ursache und Lösung dokumentieren (PR-18/19) | [DEFECT_LOG.md](../testing/DEFECT_LOG.md), 24 Einträge |
| Coding-Standards, automatisch geprüft | Einheitlicher, lesbarer Code (PR-14) | [CODING_GUIDELINES.md](../CODING_GUIDELINES.md), ruff/ESLint/Prettier in CI |
| Architekturentscheidungen als ADR | Begründungen bleiben erhalten (Nygard 2011) | [DECISIONS.md](../architecture/DECISIONS.md) |
| Reviews mit Checklisten | Fehler finden, die Tests nicht finden (Fagan 1976) | [REVIEW_GUIDELINES.md](../testing/REVIEW_GUIDELINES.md), [REVIEW_LOG.md](../testing/REVIEW_LOG.md) |
| Definition of Done | Gemeinsames Verständnis von „fertig“ | Liste unten |
| Backlog und Fortschritt | Fortschritt sichtbar (PR-22) | User-Story-Tabelle mit Priorität und Teststatus; Git-Historie und CI-Läufe; kein separates Board (siehe Reflexion) |

**Definition of Done:**
1. Anforderung mit ID und Akzeptanzkriterien vorhanden.
2. Code folgt den Coding-Standards, und Lint, Format und Typen sind grün.
3. Tests mit ID sind geschrieben, und alle Tests laufen grün in CI.
4. Docstrings und Dokumentation sind aktualisiert, die Traceability-Matrix ist ergänzt.
5. Review nach Checkliste C ist durchgeführt.
6. Die Funktion ist online deployt und dort kurz geprüft.

## 3. Planung und Verlauf

### 3.1 Meilensteine (Vorgabe der Kursbeschreibung)

| Datum | Meilenstein | Ergebnis im Repository |
|---|---|---|
| 30.09. | P1 Idee und Team | Problem, Zielgruppe und Hypothesen (Anforderungsspezifikation) |
| 14.10. | P2 Anforderungen, erstes Feedback | Use Cases, User Stories, NFR |
| 28.10. | P3 Architektur, Prototyp | Architektur und ADRs; das Repository beginnt am 02.12. mit dem ersten lauffähigen Stand |
| 11.11. | P4 Implementierung, Feedback-Runde | Backend, Sprach-KI, Dashboard (02.12.) |
| 25.11. | P5 Qualität und Tests | 98 automatisierte Tests im ersten Lauf (02.12.), Fehlerprotokoll |
| 09.12. | P6 Nutzertests, Reifegrad | Lauffähige Online-Version (https://ki-rufbot.vercel.app); Vorführung und Tests mit Kommilitonen und weiteren Personen (FB-05, FB-06) |
| 16.12. | P7 Demo und Abgabe | geplant; laut Team (13.12.) Vorstellung mit Feedback |
| 10.01.2027 | Abgabe der Software (Angabe des Teams, 13.12.) | geplant; Feedback vom 16.12. bis dahin eingearbeitet |

### 3.2 Inkremente laut Repository

| Datum | Inkrement | Commits | Ergebnis |
|---|---|---|---|
| 02.12. | Backend, Datenmodell, API, Bot-Tools, Tests | `93396bb` | 98 Backend-Tests, erste Testrunde mit 9 Fehlschlägen → DEF-001..004 |
| 02.12. | Sprach-KI und Dashboard | `2efcf97`, `e2396e2`, `bd5eb14`, `659b9f9` | Erstes echtes Gespräch (MT-VOICE-01) → DEF-008..011 |
| 02.12. | Online-Betrieb | `25e27cc`, `d93d56b`, `6c74250` | Vercel + Neon |
| 08.12. | Stabilisierung Sprach-KI, Webseite, E-Mails | `ef7cdf9` … `026af96` | DEF-012..015 |
| 09.12. | Selbstbedienung, Datenschutz, Statistik, Benutzer, Export, Suche, Verlauf | `c8f44bd` … `6788a2f` | 204 + 54 + 12 Tests |
| 09.12. | Doku, Coding-Standards, CI | `2f6e9d6`, `4f8b0db` | CI grün |
| 10.12. | Abgabedokumente | `2e83c73`, `8d453c5` | Anforderungen, Architektur, Tests, Management |
| 10.12. | Direktbuchung, Reifengrößen, Tagesfilter, Löschen, Abhaken | `badeba2` … `602cd8d` | 229 + 54 + 15 Tests |
| 10.12. | Dunkelmodus, Kundenübersicht, KI-Qualitätsprüfung | `880ada6` … `e7c0280` | 238 + 62 + 15 Tests, CI grün |

### 3.3 Planabweichungen

- **Echte Telefonnummer gestrichen:** Eine Rufnummer kostet Geld und muss bestellt werden. Stattdessen
  läuft das Gespräch im Browser (ADR-04). Die Funktion für Anrufende bleibt dieselbe.
- **Terminbuchung erweitert:** Geplant war, dass die KI nur Anfragen aufnimmt (ADR-06). Später kam die
  Direktbuchung freigegebener Routineleistungen hinzu (ADR-13), weil ein Reifenwechsel keine
  Rückfrage der Werkstatt braucht.
- **Feedback offen statt nach Leitfaden:** Geplant waren strukturierte Nutzertests mit festen Aufgaben
  und Fragebogen. Tatsächlich wurde das Feedback in offenen Gesprächen eingeholt: Interviews mit
  Mitarbeitenden aus der Praxis, die Vorführung bei Kommilitonen, Tests weiterer Personen und der
  Test durch eine Fachabteilung mit 20 Mitarbeitenden (FB-04 bis FB-08). Das ging schneller und passte besser zur knappen Zeit, liefert aber keine
  Messwerte. Der Leitfaden bleibt für eine spätere Runde.
- **Konzentrierte Arbeitsphasen:** Die Commits verteilen sich auf sechs Tage (siehe Statistik). Die
  Arbeit fand in wenigen langen Sitzungen statt statt in einem gleichmäßigen Takt.

### 3.4 Aufwand je Person und Tätigkeit (PR-23)

Stunden wurden nicht laufend erfasst. Da alle Tätigkeiten in gemeinsamen Arbeitstreffen erledigt
wurden, verteilt sich der Aufwand für jede Tätigkeit gleichmäßig auf die drei Teammitglieder:

| Tätigkeit | Tom | Mohammad | Akram |
|---|---|---|---|
| Anforderungen | ⅓ | ⅓ | ⅓ |
| Architektur und Entwurf | ⅓ | ⅓ | ⅓ |
| Implementierung | ⅓ | ⅓ | ⅓ |
| Test und Qualitätssicherung | ⅓ | ⅓ | ⅓ |
| Management, Feedback, Präsentationen | ⅓ | ⅓ | ⅓ |

 Die Produktivität (Commits, Codezuwachs,
Bereiche, Hauptbeitragende je Datei) zeigt die Projektstatistik in Abschnitt 5.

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

**Ehrliche Einordnung:** Laut Git stammen alle 51 Commits (Stand 13.12.2026) von einem Konto (tk13337) an 6 Tagen. Die
Kursbeschreibung verlangt kontinuierliche Commits, die auf das Team verteilt sind (PR-21). Der Grund: Das Team
hat in gemeinsamen Treffen an einem Rechner gearbeitet, und die Ergebnisse wurden von dort über ein
Konto eingespielt; 23 der 51 Commits nennen Mohammad und Akram ausdrücklich als Co-Autoren. Die
Git-Statistik bildet die gemeinsame Arbeit deshalb nicht ab. Die tatsächliche Verteilung zeigt
Abschnitt 1. Für künftige Projekte gilt: Jedes
Mitglied committet mit dem eigenen Konto (siehe Reflexion).

| Kennzahl | Wert (10.12.2026) |
|---|---|
| Commits | 35 |
| Zeilen Code und Doku (ohne generierte Dateien) | ca. 31 000 hinzugefügt |
| Automatisierte Tests | 426 (328 Backend, 82 Frontend, 16 Browser) |
| Testabdeckung Backend | 96 % |
| Dokumentierte Fehler | 23, alle behoben |
| Architekturentscheidungen | 16 ADR |
| User Stories / NFR | 33 / 10 |

## 6. Risiken

| ID | Risiko | Wahrscheinlichkeit | Auswirkung | Maßnahme | Stand |
|---|---|---|---|---|---|
| R-01 | Guthaben der Sprach-KI ist bei der Demo aufgebraucht | mittel | hoch | Verständliche Meldung (DEF-013); Guthaben vor P7 prüfen; Dashboard funktioniert auch ohne KI | offen |
| R-02 | KI erfindet Auskünfte | mittel | hoch | Tools liefern nur Daten aus der Wissensbasis; Systemprompt; AT-06 | reduziert |
| R-03 | Doppelbuchungen | niedrig | mittel | Reservierung + Konfliktprüfung (CT-APPT-03) | erledigt |
| R-04 | API-Schlüssel gelangt ins Repository oder in den Browser | niedrig | hoch | `.gitignore`, Prüfung vor jedem Push, Test CT-SET-04/CT-VOICE-04 | erledigt |
| R-05 | Missbrauch des öffentlichen Gesprächsstarts (Kosten) | mittel | mittel | Rate-Limit (ADR-09), Limit bei ElevenLabs | reduziert |
| R-06 | Ungleich verteilte Beiträge im Team sichtbar in Git | hoch | hoch (Bewertung) | Gemeinsame Arbeit dokumentiert; Co-Autoren in Commits vermerkt | eingetreten |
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
| P-08 | Commits auf wenige Tage und ein Konto konzentriert | Arbeit in wenigen langen gemeinsamen Treffen an einem Rechner; Änderungen über ein Konto eingespielt | Gemeinsame Arbeit und Co-Autoren dokumentiert; künftig eigene Konten und kleinere, häufigere Commits | PROJECT_STATISTICS.md |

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

## 9. Reflexion (Post-Mortem)

| Frage | Antwort |
|---|---|
| Was lief gut? | Die Entscheidung, alle Regeln ins Backend zu legen und die KI nur über Tools zugreifen zu lassen (ADR-03, ADR-06). Als die KI im ersten echten Gespräch einen offenen Rückruf als „erledigt“ meldete (DEF-011), ließ sich das mit einer Regel im Backend beheben und mit einem Test absichern. Ebenso die automatisierten Tests: Jeder gefundene Fehler hat einen Regressionstest, und die CI fand einen Fehler, der lokal nicht auftrat (DEF-023). |
| Was lief schlecht? | Das Feedback von außen wurde nur sinngemäß festgehalten, nicht mit Fragebogen und Protokoll; es ist dadurch weniger belastbar. Die Arbeit war auf wenige Tage konzentriert, und alle Commits liefen über ein Konto. Der erste Testlauf hatte 9 Fehlschläge, weil Tests und Code parallel ohne Abgleich entstanden (P-01). |
| Was würden wir anders machen? | Rückmeldungen gleich beim Gespräch kurz protokollieren und die Nutzertests nach Leitfaden mit Fragebogen durchführen. Jedes Mitglied committet mit eigenem Konto, in kleinen Schritten über die ganze Laufzeit. Ein Board (z. B. GitHub Projects) von Anfang an führen. Reviews nach den vorhandenen Checklisten regelmäßig durchführen und protokollieren. |
| Welche Praktiken haben sich bewährt, welche nicht? | Bewährt: CI bei jedem Push, Regressionstest je Fehler, ADRs, automatisch geprüfte Coding-Standards, Deployment nach jedem Inkrement. Nicht ausreichend gelebt: gleichmäßiger Arbeitsfluss, Board, protokollierte Reviews. |
| Wie gut passte die Schätzung zum Aufwand? | Der Aufwand für den Online-Betrieb wurde unterschätzt: Die meisten Fehler zeigten sich erst dort (DEF-012 bis DEF-016) und kosteten Zeit, die für strukturierte Nutzertests geplant war. |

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
