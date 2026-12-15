# Anforderungen aus der Aufgabenstellung (Professor)

**Kurs:** Software-Projekt, Hochschule Flensburg, WS 2026/27 (Kai Petersen)
**Quellen:**
- **[KB]** `Software_Project_WS_2026_27.pdf` – Kursbeschreibung (12 Seiten)
- **[TIPS]** `L01_Projekt_Tips_WS26_27.key.pdf` – Vorlesungsfolien „Tips und Übersicht“

**Stand:** 02.12.2026 – erstellt in Phase 1 (Analyse); Status und Artefakte aktualisiert am 15.12.2026

> Hinweis: Diese Datei enthält **nur** Anforderungen, die sich direkt aus den beiden Dokumenten ergeben.
> Die fachlichen Funktionen des Rufbots (Termine, Rückrufe, Wissensbasis usw.) stammen vom Team
> und werden separat in `PRODUCT_REQUIREMENTS.md` dokumentiert – sie sind **keine** Vorgaben des Professors.

Statuswerte: `Erfüllt` · `Teilweise` · `Nicht erfüllt` · `In Arbeit` · `Offen`

---

## 1. Zeitplan (aus [KB] Abschnitt 5.1)

| Datum | Termin | Inhalt | Status am 15.12.2026 |
|---|---|---|---|
| 30.09. | P1 | Idee & Team | vergangen |
| 14.10. | P2 | Anforderungen & erstes Feedback | vergangen |
| 28.10. | P3 | Architektur & Prototyp | vergangen |
| 11.11. | P4 | Implementierung & Feedback-Runde | vergangen |
| 25.11. | P5 | Qualität & Tests | vergangen |
| 02.12. | Arbeit / Nutzertests | End-User-Tests mit realen Personen | vergangen |
| 09.12. | P6 | Nutzertests & Reifegrad, lauffähige Software (online oder Desktop) | vergangen |
| **16.12.** | **P7 + Abgabe** | Demo, Qualitätsdiskussion, Reflexion, Projektabgabe | **Vorstellung mit Feedback; Software-Abgabe am 10.01.2027** |

> **Ergänzung 13.12.2026 (Angabe des Teams, nicht aus [KB] oder [TIPS]):** Am 16.12. stellt das Team das Projekt
> vor und erhält Feedback. Die Software wird erst am **10.01.2027** abgegeben; das Feedback vom 16.12. kann bis
> dahin eingearbeitet werden.

---

## 2. Anforderungen

| ID | Beschreibung | Quelle | Prio | Umsetzung | Softwarefunktion / Artefakt | Nachweis / Test | Status am 15.12.2026 |
|---|---|---|---|---|---|---|---|
| PR-01 | Anforderungen werden erhoben, dokumentiert und validiert | KB §1, §3.1, §7.1 | Muss | Anforderungsdokument mit IDs, User Stories + Use Cases, Rationale, Stakeholder | `docs/requirements/PRODUCT_REQUIREMENTS.md` | Checkliste in `REVIEW_GUIDELINES.md` | Erfüllt |
| PR-02 | Anforderungen so detailliert, dass Außenstehende sie verstehen und umsetzen könnten; **mehr als 10–12 abstrakte User Stories** | KB §6.3, §7.1 | Muss | Detaillierte, testbare Anforderungen mit Akzeptanzkriterien | `PRODUCT_REQUIREMENTS.md` (44 User Stories, 10 NFR) | Akzeptanzkriterien → Testfälle in `TESTING.md` | Erfüllt |
| PR-03 | Rationale und Stakeholder je Anforderung, Pre-Traceability inkl. Feedback-Herkunft | KB §6.3, §7.1 | Muss | Spalten „Rationale“, „Stakeholder“, „Herkunft“ | `PRODUCT_REQUIREMENTS.md` | – | Erfüllt |
| PR-04 | Mehrere, komplementäre Dokumentationsformen für Anforderungen | KB §8 (Rubrik) | Soll | User Stories + Use-Case-Diagramm + Gesprächsszenarien | `PRODUCT_REQUIREMENTS.md` (Abschnitt Use Cases) | – | Erfüllt |
| PR-05 | **Kontinuierliches Feedback von realen Kunden/Experten**: wer, wie, Ergebnis, Konsequenz | KB §2.2, §4 | Muss | Feedback-Protokoll mit Feedbackgebern, Anlass und Konsequenz | `docs/feedback/FEEDBACK_LOG.md` (FB-01..08) | – | Teilweise: Feedback vorhanden (u. a. Fachabteilung mit 20 Personen, FB-07/08), aber offen erhoben und sinngemäß festgehalten |
| PR-06 | Traceability Feedback → Anforderung → Umsetzung | KB §2.3 | Muss | Feedback-IDs in „Herkunft“, Traceability-Matrix | `REQUIREMENTS_TRACEABILITY.md` | – | Erfüllt |
| PR-07 | High-Level-Architektur (Komponenten, Konnektoren) und Verhalten modelliert | KB §3.1, §6.4, §7.2 | Muss | Komponentendiagramm, Sequenzdiagramme (Anruf → Tool → Backend) | `docs/architecture/ARCHITECTURE.md` | – | Erfüllt |
| PR-08 | Detailentwurf: Klassendiagramm, Aktivitäts-/Sequenzdiagramme, ER-Datenmodell | KB §3.1, §7.2 | Muss | Klassen-, ER-, Aktivitäts-, Zustands- und Sequenzdiagramme (Mermaid) | `docs/architecture/ARCHITECTURE.md` | – | Erfüllt |
| PR-09 | Begründung der Architektur- und Modellwahl (Architekturstil, Notationen) | KB §3.1, §6.4, §7.2 | Muss | Architecture Decision Records | `docs/architecture/DECISIONS.md` (ADR-01..19) | – | Erfüllt |
| PR-10 | Gute Entwurfsprinzipien: Modularisierung, Information Hiding, lose Kopplung, hohe Kohäsion; klare Schnittstellen | KB §7.2 | Muss | Schichtenarchitektur, Sprach- und E-Mail-Dienst hinter Schnittstellen | `backend/app/` (api, services, models, voice, notifications) | Review RV-02 | Erfüllt |
| PR-11 | Traceability Anforderung → Realisierung | KB §6.4, §7.2 | Muss | Matrix Anforderung → Modul/Datei → Test | `REQUIREMENTS_TRACEABILITY.md` | – | Erfüllt |
| PR-12 | Implementierung konsistent mit Architektur, kein Monolith in einer Datei | KB §7.3 | Muss | Ordnerstruktur folgt Komponentendiagramm | gesamter Code | Review RV-02 | Erfüllt |
| PR-13 | Quellcode dokumentiert (Ein-/Ausgaben, Rolle von Klassen) | KB §7.3 | Muss | Docstrings / TSDoc, automatisch geprüft (ruff) | gesamter Code | Inspektion RV-01 | Erfüllt |
| PR-14 | Coding-Standards vereinbart, **begründet** und durchgesetzt | KB §3.1, §6.5, §7.3 | Muss | `CODING_GUIDELINES.md` + ruff, ESLint, Prettier in der CI | `docs/CODING_GUIDELINES.md`, `.github/workflows/ci.yml` | Lint-Lauf in der CI | Erfüllt |
| PR-15 | Testfälle auf mehreren Ebenen: Unit, Komponente, Akzeptanz | KB §6.6, §7.4 | Muss | pytest, Vitest, Playwright, Gesprächsszenarien | `backend/tests/`, `frontend/tests/`, `frontend/e2e/` | 426 automatisierte Tests | Erfüllt |
| PR-16 | Testfälle wiederholbar/ausführbar, Inputs und Test-Orakel klar | KB §6.6, §7.4 | Muss | Testfallkatalog mit Eingabe/Erwartung, automatisiert wo möglich | `docs/testing/TESTING.md` | – | Erfüllt |
| PR-17 | Review-/Inspektions-Guidelines | KB §3.1, §6.6, §7.4 | Muss | Ablauf und Checklisten | `docs/testing/REVIEW_GUIDELINES.md` | – | Erfüllt |
| PR-18 | Test- und Review-Ergebnisse dokumentiert (bestanden/fehlgeschlagen, Bug-Beschreibungen) | KB §6.6, §7.4 | Muss | Testläufe, Fehlerprotokoll, Review-Protokoll | `TESTING.md`, `DEFECT_LOG.md`, `REVIEW_LOG.md`, `MANUAL_TEST_LOG.md` | – | Erfüllt (2 protokollierte Reviews) |
| PR-19 | **Defekte als Tickets nachverfolgt** (z. B. GitHub Issues) | KB §3.1 (QA) | Muss | Fehlerprotokoll mit ID, Fund, Ursache, Behebung, Regressionstest | `docs/testing/DEFECT_LOG.md` (DEF-001 ff.) | Regressionstest je Fehler | Teilweise: Fehlerprotokoll im Repository statt GitHub Issues |
| PR-20 | Konfigurationsmanagement (z. B. GitHub); Historie nachvollziehbar: **wer hat wann was committet** | KB §4 | Muss | Git + GitHub-Repository, CI | Repository | – | Erfüllt |
| PR-21 | **Commits kontinuierlich und auf mehrere Teammitglieder verteilt** | KB §6.5, §7.3 | Muss | Jedes Teammitglied committet mit eigenem Account | Git-Historie | – | Teilweise: Commits über ein Konto mit Co-Author-Angaben, auf wenige Tage konzentriert (siehe Reflexion) |
| PR-22 | Projekt-Tracking mit Board (Jira, Trello, GitHub Projects …), Fortschritt jederzeit sichtbar | KB §4 | Muss | User-Story-Tabelle als Backlog, Git-Historie, CI | `PRODUCT_REQUIREMENTS.md`, `MANAGEMENT.md` | – | Nicht erfüllt: kein separates Board (siehe Reflexion) |
| PR-23 | Projektstatistiken: Aufwand je Teammitglied nach Aktivität; Produktivität (Commits, Codezuwachs, Hauptbeitragende je Datei) | KB §3.1 (Management) | Muss | Auswertung der Git-Historie, Aufwand je Person und Tätigkeit | `scripts/git_stats.py`, `PROJECT_STATISTICS.md`, `MANAGEMENT.md` | – | Erfüllt (Stunden nicht laufend erfasst) |
| PR-24 | Lebenszyklusmodell und Praktiken gewählt, begründet, nachweislich eingehalten | KB §3.2, §7.5 | Muss | Iterativ-inkrementell, Praktiken mit Nachweis | `MANAGEMENT.md` Abschnitt 2 | – | Erfüllt |
| PR-25 | Projektplan (Schätzungen, Priorisierung, Risiken); Planabweichungen führen zur Plananpassung | TIPS S. 4, S. 7 | Muss | Planung und Verlauf, MoSCoW, Risiken | `MANAGEMENT.md` Abschnitte 3 und 6 | – | Erfüllt |
| PR-26 | Probleme dokumentiert mit nachvollziehbaren Lösungen | KB §7.5, §8 | Muss | Probleme und Lösungen, Fehlerprotokoll | `MANAGEMENT.md` Abschnitt 7, `DEFECT_LOG.md` | – | Erfüllt |
| PR-27 | Entscheidungen durch Literatur/Referenzen gestützt | KB §7.5, §8 | Soll | Referenzen in ADRs und Management | `DECISIONS.md`, `MANAGEMENT.md` (Literatur) | – | Erfüllt |
| PR-28 | Post-Mortem / Reflexion: Praktiken, was gut/schlecht lief, Verbesserungen, Statistiken | KB §1, §3.1; TIPS S. 4 | Muss | Reflexion | `MANAGEMENT.md` Abschnitt 9 | – | Erfüllt |
| PR-29 | **End-User-Tests mit realen Personen** inkl. Ergebnissen und Konsequenzen | KB §5.1 (02.12.), §6.7 | Muss | Offene Tests der Online-Version; Leitfaden mit Protokollvorlage | `docs/testing/USER_TESTS.md`, `FEEDBACK_LOG.md` | – | Teilweise: offene Tests mit Kommilitonen, weiteren Personen und einer Fachabteilung (FB-05..07); keine Runde nach Leitfaden mit Fragebogen |
| PR-30 | **Lauffähige Version online gehostet oder als direkt lauffähige Desktop-Anwendung** inkl. Start-/Installationsanleitung | KB §4 (Abgabe), §6.7, §10 | Muss | Online-Hosting (Vercel + Neon), Anleitung für lokalen Start | https://ki-rufbot.vercel.app, `README.md`, `docs/DEPLOYMENT.md` | E2E-Tests, Health-Check | Erfüllt |
| PR-31 | Abgabe über Moodle als ZIP **und** Repository-Link | KB §10 | Muss | ZIP mit Berichten, Code und Tests | `KI-Rufbot_Abgabe.zip` (lokal gebaut) | – | In Arbeit: Hochladen durch das Team zur Abgabe |
| PR-32 | Dateibenennung: `<name>_requirements.pdf`, `<name>_design.pdf`, Ordner `<name>_implementation`, `<name>_testing.pdf`, `<name>_management.pdf` (inkl. Einladung zum Board), Feedback-Dokumentation | KB §10 | Muss | Markdown-Doku → PDF-Export | `abgabe/` | – | Erfüllt; Einladung zum Board entfällt (kein Board) |
| PR-33 | Jedes Dokument nennt Autorinnen/Autoren mit relativem Beitrag in % | KB §10 | Muss | Titelblatt jedes Abgabedokuments | `docs/abgabe/config.json`, alle PDFs | – | Erfüllt |
| PR-34 | Rollenverteilung: Requirements, Architektur, Implementierung, QA, Management (4–6 Personen) | KB §3.1, §9 | Muss | Rollen gemeinsam ausgefüllt, begründet | `MANAGEMENT.md` Abschnitt 1 | – | Erfüllt (Team mit 3 Personen) |
| PR-35 | Programmiersprache/Umgebung, mit der das Team **vertraut** ist | KB §3.3 | Stark empfohlen | Python/FastAPI und Next.js/TypeScript | Tech-Stack | – | Angabe des Teams (nicht im Repository belegt) |
| PR-36 | Artefakte sind stimmig zueinander | TIPS S. 7 | Muss | Gemeinsame IDs über Anforderungen, Architektur, Code, Tests | alle | Test UT-AGENT-01 (Werkzeuge ↔ Agent-Konfiguration) | Erfüllt |
| PR-37 | P6: lauffähige Software zeigen, Fortschritt und Restaufgaben klar | KB §6.7 | Muss (Bestehen) | Lauffähige Online-Version zum 09.12. | gesamte Software | – | Erfüllt (online seit 02.12.) |
| PR-38 | P7: Demo der finalen Software, fundierte Qualitätsdiskussion, Reflexion | KB §6.8 | Muss (Bestehen) | Vorstellung am 16.12.2026 | gesamte Software | – | In Arbeit (Termin 16.12.) |

---

## 3. Bewertungsrubrik (aus [KB] §8)

5 Kategorien × 4 Kriterien × 0–3 Punkte = max. 60 Punkte. Voraussetzung: alle Pflichtpräsentationen bestanden.

| Kategorie | Kriterien | Zugeordnete Anforderungen |
|---|---|---|
| Anforderungen | Detailgrad, Notation, Dokumentationsformen, Erhebung & Validierung | PR-01 bis PR-06 |
| Architektur & Entwurf | High-Level-Struktur, Detailentwurf, Begründung, Entwurfsprinzipien | PR-07 bis PR-11 |
| Implementierung | Projektstruktur, Doku aus Code, Coding-Standards, Konsistenz zur Architektur | PR-12 bis PR-14 |
| Testen | Testfalldefinition, Testausführung, Reviews & Inspektionen, Ergebnisdokumentation | PR-15 bis PR-19 |
| Management | Entwicklungspraktiken, kontinuierlicher Fortschritt, Problemdokumentation, Literatur | PR-20 bis PR-28 |

---

## 4. Was die Software allein NICHT erfüllen kann

Diese Punkte werden bewertet, lassen sich aber nicht durch Code erzeugen:

- **Reales Kundenfeedback** (PR-05, PR-06) – echte Gespräche mit Werkstätten, Arztpraxen o. ä.
- **End-User-Tests mit realen Personen** (PR-29) – offen durchgeführt, eine Runde nach Leitfaden fehlt
- **Commits verteilt auf mehrere Teammitglieder** (PR-21) – nur möglich, wenn jedes Mitglied selbst committet
- **Aufwand je Teammitglied** (PR-23), **Rollenverteilung** (PR-34), **Autorenanteile** (PR-33), **Reflexion** (PR-28)

Für alle diese Punkte gibt es Vorlagen; die Inhalte hat das Team geliefert (Stand siehe Statusspalte).

---

## 5. Fragen aus der Analyse

| ID | Frage | Warum relevant | Antwort (15.12.2026) |
|---|---|---|---|
| F-01 | Welche Präsentationen (P1–P5) wurden bestanden und was wurde dort bereits vorgestellt (Anforderungen, Architektur, Lebenszyklusmodell, Rollen)? | Neue Artefakte müssen zu bereits Präsentiertem passen (PR-36) | Im Repository nicht dokumentiert. |
| F-02 | Gibt es bereits ein Repository, ein Board oder Dokumente aus P1–P5 außerhalb dieses Ordners? | Historie und kontinuierlicher Fortschritt (PR-20, PR-22) | Repository auf GitHub; kein Board (PR-22). |
| F-03 | Online-Hosting oder Desktop-Anwendung für die lauffähige Version? | PR-30; Hosting bedeutet ggf. Accounts/Kosten | Online-Hosting auf Vercel + Neon (ADR-07). |
| F-04 | Mit welchen Sprachen ist das Team vertraut? Passt Python/FastAPI + Next.js/TypeScript? | PR-35 | Angabe des Teams, im Repository nicht belegt. |
| F-05 | Wer ist im Team, wer hat welche Rolle, wie heißen die GitHub-Accounts? | PR-21, PR-32, PR-33, PR-34 | Tom, Mohammad, Akram; Rollen gemeinsam (MANAGEMENT.md Abschnitt 1). |
| F-06 | Wurde bereits reales Feedback gesammelt, und wo ist es dokumentiert? | PR-05, PR-06 | Ja, FEEDBACK_LOG.md (FB-01..08). |
