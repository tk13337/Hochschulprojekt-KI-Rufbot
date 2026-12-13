# Anforderungen aus der Aufgabenstellung (Professor)

**Kurs:** Software-Projekt, Hochschule Flensburg, WS 2026/27 (Kai Petersen)
**Quellen:**
- **[KB]** `Software_Project_WS_2026_27.pdf` – Kursbeschreibung (12 Seiten)
- **[TIPS]** `L01_Projekt_Tips_WS26_27.key.pdf` – Vorlesungsfolien „Tips und Übersicht“

**Stand:** 02.12.2026 – erstellt in Phase 1 (Analyse)

> Hinweis: Diese Datei enthält **nur** Anforderungen, die sich direkt aus den beiden Dokumenten ergeben.
> Die fachlichen Funktionen des Rufbots (Termine, Rückrufe, Wissensbasis usw.) stammen vom Team
> und werden separat in `PRODUCT_REQUIREMENTS.md` dokumentiert – sie sind **keine** Vorgaben des Professors.

Statuswerte: `Offen` · `In Arbeit` · `Erfüllt` · `Nicht durch Software lösbar (Team-Aufgabe)` · `Abgelaufen / prüfen`

---

## 1. Zeitplan (aus [KB] Abschnitt 5.1)

| Datum | Termin | Inhalt | Status am 13.12.2026 |
|---|---|---|---|
| 30.09. | P1 | Idee & Team | vergangen – Ergebnis beim Team erfragen |
| 14.10. | P2 | Anforderungen & erstes Feedback | vergangen – Ergebnis beim Team erfragen |
| 28.10. | P3 | Architektur & Prototyp | vergangen – Ergebnis beim Team erfragen |
| 11.11. | P4 | Implementierung & Feedback-Runde | vergangen – Ergebnis beim Team erfragen |
| 25.11. | P5 | Qualität & Tests | vergangen – Ergebnis beim Team erfragen |
| 02.12. | Arbeit / Nutzertests | End-User-Tests mit realen Personen | vergangen |
| 09.12. | P6 | Nutzertests & Reifegrad, lauffähige Software (online oder Desktop) | vergangen |
| **16.12.** | **P7 + Abgabe** | Demo, Qualitätsdiskussion, Reflexion, Projektabgabe | **in 3 Tagen** |

> **Ergänzung 13.12.2026 (Angabe des Teams, nicht aus [KB] oder [TIPS]):** Am 16.12. stellt das Team das Projekt
> vor und erhält Feedback. Die Software wird erst am **10.01.2027** abgegeben; das Feedback vom 16.12. kann bis
> dahin eingearbeitet werden.

---

## 2. Anforderungen

| ID | Beschreibung | Quelle | Prio | Geplante Umsetzung | Softwarefunktion / Artefakt | Testfall | Status |
|---|---|---|---|---|---|---|---|
| PR-01 | Anforderungen werden erhoben, dokumentiert und validiert | KB §1, §3.1, §7.1 | Muss | Anforderungsdokument mit IDs, Notation (User Stories + Use Cases), Rationale, Stakeholder | `docs/requirements/*` | Review RV-REQ | Offen |
| PR-02 | Anforderungen so detailliert, dass Außenstehende sie verstehen und umsetzen könnten; **mehr als 10–12 abstrakte User Stories** | KB §6.3, §7.1 | Muss | Detaillierte, testbare Anforderungen mit Akzeptanzkriterien | `PRODUCT_REQUIREMENTS.md` | Review RV-REQ | Offen |
| PR-03 | Rationale und Stakeholder je Anforderung, Pre-Traceability inkl. Feedback-Herkunft | KB §6.3, §7.1 | Muss | Spalten „Rationale“, „Stakeholder“, „Quelle/Feedback-ID“ | `PRODUCT_REQUIREMENTS.md` | Review RV-REQ | Offen |
| PR-04 | Mehrere, komplementäre Dokumentationsformen für Anforderungen | KB §8 (Rubrik) | Soll | User Stories + Use-Case-Diagramm + Gesprächsszenarien | `docs/requirements/` | Review RV-REQ | Offen |
| PR-05 | **Kontinuierliches Feedback von realen Kunden/Experten**: wer, wie, Ergebnis, Konsequenz | KB §2.2, §4 | Muss | Feedback-Log-Vorlage; Inhalte liefert das Team | `docs/feedback/FEEDBACK_LOG.md` | – | **Team-Aufgabe** |
| PR-06 | Traceability Feedback → Anforderung → Umsetzung | KB §2.3 | Muss | Traceability-Matrix mit Feedback-Spalte | `REQUIREMENTS_TRACEABILITY.md` | Review RV-REQ | Offen |
| PR-07 | High-Level-Architektur (Komponenten, Konnektoren) und Verhalten modelliert | KB §3.1, §6.4, §7.2 | Muss | Komponentendiagramm, Sequenzdiagramm (Anruf → Tool → Backend) | `docs/architecture/` | Review RV-ARCH | Offen |
| PR-08 | Detailentwurf: Klassendiagramm, Aktivitäts-/Sequenzdiagramme, ER-Datenmodell | KB §3.1, §7.2 | Muss | UML-Klassendiagramm, ER-Diagramm, Aktivitätsdiagramm Gesprächsablauf | `docs/architecture/`, `docs/diagrams/` | Review RV-ARCH | Offen |
| PR-09 | Begründung der Architektur- und Modellwahl (Architekturstil, Notationen) | KB §3.1, §6.4, §7.2 | Muss | Architecture Decision Records (ADR) | `docs/architecture/decisions/` | Review RV-ARCH | Offen |
| PR-10 | Gute Entwurfsprinzipien: Modularisierung, Information Hiding, lose Kopplung, hohe Kohäsion; klare Schnittstellen | KB §7.2 | Muss | Schichtenarchitektur, Voice-Provider hinter Interface | Backend-Struktur | Review RV-CODE | Offen |
| PR-11 | Traceability Anforderung → Realisierung | KB §6.4, §7.2 | Muss | Matrix Anforderung → Modul/Datei → Test | `REQUIREMENTS_TRACEABILITY.md` | – | Offen |
| PR-12 | Implementierung konsistent mit Architektur, kein Monolith in einer Datei | KB §7.3 | Muss | Ordnerstruktur folgt Komponentendiagramm | gesamter Code | Review RV-CODE | Offen |
| PR-13 | Quellcode dokumentiert (Ein-/Ausgaben, Rolle von Klassen) | KB §7.3 | Muss | Docstrings / TSDoc | gesamter Code | Review RV-CODE | Offen |
| PR-14 | Coding-Standards vereinbart, **begründet** und durchgesetzt | KB §3.1, §6.5, §7.3 | Muss | `CODING_GUIDELINES.md` + Linter/Formatter (ruff, ESLint, Prettier) | Lint-Konfiguration | Lint-Lauf | Offen |
| PR-15 | Testfälle auf mehreren Ebenen: Unit, Komponente, Akzeptanz | KB §6.6, §7.4 | Muss | pytest + Frontend-Tests + Akzeptanz-Szenarien | `backend/tests/`, `frontend/__tests__/` | alle | Offen |
| PR-16 | Testfälle wiederholbar/ausführbar, Inputs und Test-Orakel klar | KB §6.6, §7.4 | Muss | Testfall-Tabelle mit Eingabe/Erwartung, automatisiert wo möglich | `TESTING.md` | – | Offen |
| PR-17 | Review-/Inspektions-Guidelines | KB §3.1, §6.6, §7.4 | Muss | Checklisten für Anforderungen, Architektur, Code, Bot-Gespräche | `docs/testing/REVIEW_GUIDELINES.md` | – | Offen |
| PR-18 | Test- und Review-Ergebnisse dokumentiert (bestanden/fehlgeschlagen, Bug-Beschreibungen) | KB §6.6, §7.4 | Muss | Testprotokoll aus echten Läufen | `TESTING.md` | – | Offen |
| PR-19 | **Defekte als Tickets nachverfolgt** (z. B. GitHub Issues) | KB §3.1 (QA) | Muss | GitHub Issues mit Label `bug` | GitHub | – | Offen |
| PR-20 | Konfigurationsmanagement (z. B. GitHub); Historie nachvollziehbar: **wer hat wann was committet** | KB §4 | Muss | Git + GitHub-Repo | Repository | – | Offen |
| PR-21 | **Commits kontinuierlich und auf mehrere Teammitglieder verteilt** | KB §6.5, §7.3 | Muss | Jedes Teammitglied committet mit eigenem Account | Git-Historie | – | **Team-Aufgabe / kritisch** |
| PR-22 | Projekt-Tracking mit Board (Jira, Trello, GitHub Projects …), Fortschritt jederzeit sichtbar | KB §4 | Muss | GitHub Projects Board | GitHub | – | Offen |
| PR-23 | Projektstatistiken: Aufwand je Teammitglied nach Aktivität; Produktivität (Commits, Codezuwachs, Hauptbeitragende je Datei) | KB §3.1 (Management) | Muss | Skript zur Auswertung der Git-Historie; Aufwände liefert das Team | `scripts/git_stats.py` | – | Offen (Aufwände = Team) |
| PR-24 | Lebenszyklusmodell und Praktiken gewählt, begründet, nachweislich eingehalten | KB §3.2, §7.5 | Muss | Wird vom Team geliefert (P1) | Management-Dokument | – | **Team-Aufgabe** |
| PR-25 | Projektplan (Schätzungen, Priorisierung, Risiken); Planabweichungen führen zur Plananpassung | TIPS S. 4, S. 7 | Muss | Iterationsplan bis 16.12. mit Risiken | `PROJECT_STATUS.md` | – | Offen |
| PR-26 | Probleme dokumentiert mit nachvollziehbaren Lösungen | KB §7.5, §8 | Muss | Problem-Log, Issues | `PROJECT_STATUS.md` | – | Offen |
| PR-27 | Entscheidungen durch Literatur/Referenzen gestützt | KB §7.5, §8 | Soll | Referenzen in ADRs (offizielle Doku, Fachliteratur) | ADRs | – | Offen |
| PR-28 | Post-Mortem / Reflexion: Praktiken, was gut/schlecht lief, Verbesserungen, Statistiken | KB §1, §3.1; TIPS S. 4 | Muss | Vorlage; Inhalte = Team | `management.pdf` | – | **Team-Aufgabe** |
| PR-29 | **End-User-Tests mit realen Personen** inkl. Ergebnissen und Konsequenzen | KB §5.1 (02.12.), §6.7 | Muss | Testleitfaden + Protokollvorlage; Durchführung = Team | `docs/testing/USER_TESTS.md` | AT-USER | **Team-Aufgabe, fällig jetzt** |
| PR-30 | **Lauffähige Version online gehostet oder als direkt lauffähige Desktop-Anwendung** inkl. Start-/Installationsanleitung | KB §4 (Abgabe), §6.7, §10 | Muss | Online-Hosting (Frontend + Backend) **oder** Start-Skript; siehe offene Frage F-03 | Deployment | AT-DEPLOY | Offen |
| PR-31 | Abgabe über Moodle als ZIP **und** Repository-Link | KB §10 | Muss | Abgabe-Skript, Ordnerstruktur nach Vorgabe | – | – | Offen |
| PR-32 | Dateibenennung: `<name>_requirements.pdf`, `<name>_design.pdf`, Ordner `<name>_implementation`, `<name>_testing.pdf`, `<name>_management.pdf` (inkl. Einladung zum Board), Feedback-Dokumentation | KB §10 | Muss | Markdown-Doku → PDF-Export | `submission/` | – | Offen (Namen = Team) |
| PR-33 | Jedes Dokument nennt Autorinnen/Autoren mit relativem Beitrag in % | KB §10 | Muss | Kopfzeile in jedem Abgabedokument | alle PDFs | – | **Team-Aufgabe** |
| PR-34 | Rollenverteilung: Requirements, Architektur, Implementierung, QA, Management (4–6 Personen) | KB §3.1, §9 | Muss | Wird vom Team geliefert | – | – | **Team-Aufgabe** |
| PR-35 | Programmiersprache/Umgebung, mit der das Team **vertraut** ist | KB §3.3 | Stark empfohlen | Siehe offene Frage F-04 | Tech-Stack | – | Offen |
| PR-36 | Artefakte sind stimmig zueinander | TIPS S. 7 | Muss | Gemeinsame IDs über Anforderungen, Architektur, Code, Tests | alle | Review RV-ALL | Offen |
| PR-37 | P6: lauffähige Software zeigen, Fortschritt und Restaufgaben klar | KB §6.7 | Muss (Bestehen) | Demo-fähiger Stand bis 09.12. | gesamte Software | – | Offen |
| PR-38 | P7: Demo der finalen Software, fundierte Qualitätsdiskussion, Reflexion | KB §6.8 | Muss (Bestehen) | Stand bis 16.12. | gesamte Software | – | Offen |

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
- **End-User-Tests mit realen Personen** (PR-29) – laut Plan diese Woche fällig
- **Commits verteilt auf mehrere Teammitglieder** (PR-21) – nur möglich, wenn jedes Mitglied selbst committet
- **Aufwand je Teammitglied** (PR-23), **Rollenverteilung** (PR-34), **Autorenanteile** (PR-33), **Reflexion** (PR-28)

Für alle diese Punkte werden Vorlagen erstellt; die Inhalte muss das Team liefern.

---

## 5. Offene Fragen

| ID | Frage | Warum relevant |
|---|---|---|
| F-01 | Welche Präsentationen (P1–P5) wurden bestanden und was wurde dort bereits vorgestellt (Anforderungen, Architektur, Lebenszyklusmodell, Rollen)? | Neue Artefakte müssen zu bereits Präsentiertem passen (PR-36) |
| F-02 | Gibt es bereits ein Repository, ein Board oder Dokumente aus P1–P5 außerhalb dieses Ordners? | Historie und kontinuierlicher Fortschritt (PR-20, PR-22) |
| F-03 | Online-Hosting oder Desktop-Anwendung für die lauffähige Version? | PR-30; Hosting bedeutet ggf. Accounts/Kosten |
| F-04 | Mit welchen Sprachen ist das Team vertraut? Passt Python/FastAPI + Next.js/TypeScript? | PR-35 |
| F-05 | Wer ist im Team, wer hat welche Rolle, wie heißen die GitHub-Accounts? | PR-21, PR-32, PR-33, PR-34 |
| F-06 | Wurde bereits reales Feedback gesammelt, und wo ist es dokumentiert? | PR-05, PR-06 |
