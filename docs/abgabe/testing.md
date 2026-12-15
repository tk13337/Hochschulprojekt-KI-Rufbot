---
file: testing
kind: Qualitätssicherung
title: Test- und Qualitätssicherungsdokumentation
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

## Zweck des Dokuments

Dieses Dokument beschreibt, wie die Qualität des KI-Rufbots gesichert wird, und belegt die
Ergebnisse. Es umfasst:
- die Teststrategie
- den vollständigen Katalog der automatisierten Testfälle mit Eingaben und erwarteten Ergebnissen
- die manuellen Tests mit echten Diensten
- die Richtlinien und Protokolle für Reviews
- die Testergebnisse
- das Fehlerprotokoll mit allen gefundenen Fehlern
- den Leitfaden für Nutzertests mit realen Personen

Die Testfälle verweisen auf die Anforderungen (`US-…`, `NFR-…`) der Anforderungsspezifikation. In
der Traceability-Matrix steht zu jeder Anforderung, welche Tests sie prüfen.

## Qualitätsziele

Aus den Anforderungen ergeben sich vier Qualitätsziele, an denen sich die Tests ausrichten:

| Qualitätsziel | Warum | Wie geprüft |
|---|---|---|
| **Fachliche Korrektheit** | Falsche Termine oder verlorene Rückrufe schaden der Werkstatt direkt | Unit- und Komponententests der Regeln (Zustandsautomat, Kalender), Akzeptanztests der Gesprächsabläufe |
| **Verlässlichkeit der KI** | Die KI darf nichts erfinden und nichts zusagen (NFR-02) | Akzeptanztests AT-01..10 über die Tool-Schnittstelle, manuelle Gesprächstests, Checkliste G |
| **Sicherheit und Datenschutz** | Kundendaten, API-Schlüssel und Kosten schützen (NFR-03..05) | Komponententests für Rechte, Rate-Limits, Header, Löschfrist; Code-Reviews mit Checkliste C |
| **Bedienbarkeit** | Mitarbeitende und Kunden müssen ohne Schulung zurechtkommen (NFR-06) | Browser-Tests der Abläufe aus Nutzersicht, Handy-Ansicht, Nutzertests |

## Bewertungskriterien und wo sie erfüllt werden

Das Dokument ist das Hauptergebnis der Rolle „Software-Qualitätssicherung“ (Kursbeschreibung §3.1).
Es umfasst Testfälle, Inspektions-Guidelines und Testergebnisse.

| Kriterium (Kursbeschreibung §3.1, §7.4 und §8) | Wo in diesem Dokument |
|---|---|
| Testfälle auf mehreren Ebenen (Unit, Komponente, Akzeptanz) | Teststrategie → Testebenen; Testfallkatalog (gegliedert nach Ebenen) |
| Testfälle wiederholbar/ausführbar; Inputs und Orakel klar bzw. Tests implementiert | Testfallkatalog (ID, Eingabe, erwartetes Ergebnis); Teststrategie → Tests ausführen; Kontinuierliche Integration |
| Material/Guidelines für Reviews und Inspektionen | Reviews und Inspektionen → Richtlinien (Ablauf, Schweregrade, 5 Checklisten) |
| Test- und Review-Ergebnisse dokumentiert (bestanden/fehlgeschlagen) | Testergebnisse; Manuelle Tests; Reviews → Durchgeführte Reviews |
| Klare Bug-Beschreibungen; Defekte nachverfolgt | Fehlerprotokoll (24 Fehler mit Reproduktion, Ursache, Behebung, Nachtest) |
| Kontinuierliche Tests | Kontinuierliche Integration (bei jedem Push); Testergebnisse → Entwicklung der Testanzahl |
| End-User-Tests mit realen Personen (P6) | Nutzertests mit realen Personen |

**Zur Nachverfolgung als Tickets:** Die Kursbeschreibung nennt als Beispiel GitHub, GitLab oder
Jira. Jeder Fehler hat eine feste ID (`DEF-…`). Unter dieser ID findet man ihn im Fehlerprotokoll,
im Regressionstest und bei einem Teil der Fehler auch in der Commit-Nachricht der Behebung
(z. B. Commit `ef7cdf9` zu DEF-012). Ein separates Ticket-System wurde nicht genutzt; das
Fehlerprotokoll übernimmt diese Aufgabe mit Status, Ursache und Nachtest je Fehler.

# Teststrategie

<!-- include: ../testing/TESTING.md | from: 1. Teststrategie | level: 1 -->

## Kontinuierliche Integration

Bei jedem Push auf GitHub führt GitHub Actions drei Jobs aus (`.github/workflows/ci.yml`):

| Job | Prüft | Umgebung |
|---|---|---|
| `backend` | ruff (Lint und Format), alle pytest-Tests | Ubuntu, Python 3.13 |
| `frontend` | ESLint, Prettier, TypeScript-Typprüfung, Vitest | Ubuntu, Node 22 |
| `e2e` | Playwright-Browsertests gegen frisch gestartetes Backend und Frontend | Ubuntu, Microsoft Edge |

Damit werden die Tests nicht nur lokal, sondern bei jeder Änderung in einer sauberen Umgebung
ausgeführt. Dass das nötig ist, zeigte schon der erste CI-Lauf: Er fand einen Fehler, der lokal nicht
auftrat, weil die Tests von der Zeitzone des Rechners abhingen (DEF-023).

# Testfallkatalog

Der Katalog listet alle automatisierten Testfälle mit ihrer ID, der Eingabe bzw. dem Ablauf und dem
erwarteten Ergebnis (Testorakel). Er ist nach Testebenen gegliedert, von den Akzeptanztests aus
Nutzersicht bis zu den Unit-Tests einzelner Regeln. Jeder Test ist ausführbar implementiert. Die ID
steht im Namen oder Docstring der Testfunktion in der angegebenen Datei.

<!-- include: ../testing/TESTING.md | from: 2. Testfallkatalog | level: 1 -->

# Manuelle Tests

Zwei Dinge lassen sich nicht sinnvoll automatisieren: echte Sprachgespräche, die ein Mikrofon und
Guthaben bei ElevenLabs brauchen, und der Empfang echter E-Mails. Diese Tests werden manuell nach
einem festen Schema durchgeführt und protokolliert.

<!-- include: ../testing/MANUAL_TEST_LOG.md | level: 1 -->

# Reviews und Inspektionen

## Richtlinien

<!-- include: ../testing/REVIEW_GUIDELINES.md | to: 3. Vorlage | level: 2 -->

## Durchgeführte Reviews

Formale Reviews mit Gutachtern aus dem Team nach dieser Vorlage wurden im Projektzeitraum nicht
durchgeführt. Einen Teil der Checklisten prüfen die automatisierten Werkzeuge bei jedem Push:
fehlende Docstrings und Kommentare, Namenskonventionen, Komplexität, Formatierung und Typfehler
(siehe Implementierungsdokumentation). Inhaltliche Punkte wie Sicherheit, Datenschutz und
Verständlichkeit decken die Checklisten ab; sie regelmäßig im Team anzuwenden, ist ein
Verbesserungspunkt aus der Reflexion.

# Testergebnisse

<!-- include: ../testing/TESTING.md | from: 3. Ergebnisse | level: 1 -->

# Fehlerprotokoll

Jeder gefundene Fehler ist mit derselben Struktur dokumentiert:
- wie er gefunden wurde
- Schweregrad
- Schritte zur Reproduktion
- erwartetes und tatsächliches Verhalten
- Ursache
- Behebung
- erneuter Test

Jede Behebung ist durch einen Regressionstest abgesichert. Die Fehler sind nach dem Anlass gruppiert,
bei dem sie gefunden wurden.

<!-- include: ../testing/DEFECT_LOG.md | level: 2 -->

# Nutzertests mit realen Personen

<!-- include: ../testing/USER_TESTS.md | to: 5. Protokoll | level: 1 -->

# Zusammenfassende Bewertung

Die automatisierten Tests decken alle drei Ebenen ab:
- 135 Unit-Tests im Backend und 30 im Frontend
- 196 Komponententests (144 im Backend, 52 im Frontend)
- 48 Akzeptanztests (31 Gesprächsszenarien, 1 Antwortzeitmessung und 16 Browser-Abläufe)

Alle 409 Tests bestehen, im Backend sind 95 % der Anweisungen abgedeckt. Die Tests laufen bei jeder
Änderung automatisch in GitHub Actions. Sie sind wiederholbar, weil sie mit frischer Testdatenbank,
festen Testdaten und ohne echte externe Dienste laufen.

Das Fehlerprotokoll zeigt, dass die Ebenen einander ergänzen:
- **Automatisierte Tests** fanden Fehler in Regeln und Schnittstellen, z. B. DEF-001..004 und DEF-017..019.
- **Echte Gespräche und die Nutzung der Online-Version** deckten Fehler auf, die nur im
  Zusammenspiel mit der Sprach-KI auftreten, z. B. DEF-010..013.
- **Die CI** fand einen Fehler, der nur außerhalb des Entwicklungsrechners auftrat (DEF-023).

Alle 24 Fehler sind behoben und durch Regressionstests abgesichert.

Mit realen Personen wurde die Online-Version in offenen Tests und Gesprächen geprüft: von
Kommilitoninnen und Kommilitonen, weiteren Personen und Mitarbeitenden aus der Praxis, zuletzt von
den 20 Mitarbeitenden einer Fachabteilung (ERP-Koordination). Die Rückmeldungen waren positiv und
stehen im Feedback-Protokoll (FB-04 bis FB-08).

Als nächste Schritte bleiben:
- der Nachtest einzelner Korrekturen mit echten Sprachgesprächen (MT-VOICE-02/03)
- strukturierte Nutzertests mit Aufgaben und Fragebogen nach dem Leitfaden im Kapitel
  „Nutzertests mit realen Personen“, um Bedienbarkeit und Akzeptanz auch messbar zu belegen

# Literatur {-}

- Cohn, M. (2009): *Succeeding with Agile*, Addison-Wesley (Testpyramide).
- Fagan, M. E. (1976): „Design and Code Inspections to Reduce Errors in Program Development“, *IBM Systems Journal* 15(3).
- Fowler, M. (2006): „Continuous Integration“, https://martinfowler.com/articles/continuousIntegration.html
- ISTQB (2023): *Certified Tester Foundation Level Syllabus*, Version 4.0.
- Myers, G. J., Badgett, T., Sandler, C. (2011): *The Art of Software Testing*, 3. Aufl., Wiley.
- Spillner, A., Linz, T. (2019): *Basiswissen Softwaretest*, 6. Aufl., dpunkt.
