---
file: management
kind: Management und Reflexion
title: Projektmanagement und Reflexion
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

## Zweck des Dokuments

Dieses Dokument ist das Reflexionsdokument der Rolle „Software-Management“ (Kursbeschreibung
§3.1). Es beschreibt:
- **(a)** die eingesetzten Praktiken
- **(b)** was gut und was schlecht lief
- **(c)** Verbesserungsideen
- **(d)** Projektstatistiken: Aufwand je Teammitglied nach Aktivität und eine Analyse der
  Produktivität (Commits, Codezuwachs, Hauptbeitragende je Datei)

Außerdem enthält es Planung, Risiken, die im Projekt aufgetretenen Probleme mit ihren Lösungen und
den Vergleich der Entwicklungsprozesse.

> **Hinweis:** Abschnitte mit ⚑ kann nur das Team ausfüllen: Rollen, Board, Aufwände, Reflexion.
> Alle übrigen Angaben sind aus dem Repository belegt.

## Projekt-Board

⚑ Link bzw. Einladung zum Projekt-Board (GitHub Projects, Trello o. ä.). Die Kursbeschreibung
verlangt die Einladung als Teil dieser Abgabe (§10).

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §7.5 und §8) | Wo in diesem Dokument |
|---|---|
| Wahl der Praktiken/Methoden beschrieben und begründet | Lebenszyklusmodell und Praktiken; Vergleich der Entwicklungsprozesse |
| Methoden nachweislich eingehalten (in Arbeitsprodukten sichtbar) | Praktiken und wo sie sichtbar sind (mit Nachweis je Praktik) |
| Kontinuierlicher Fortschritt (keine Last-Minute-Arbeit), mit detaillierten Statistiken | Planung und Verlauf; Projektstatistik |
| Probleme benannt; Lösungen nachvollziehbar zugeordnet | Probleme und Lösungen |
| Literatur stützt Entscheidungen | Entscheidungen mit Literatur; Literatur |
| Fortschritt über Versionierung/Board nachvollziehbar | Konfigurationsmanagement; Projekt-Board; Projektstatistik |
| Post-Mortem: Praktiken, gut/schlecht, Verbesserungen, Statistiken | Reflexion (Post-Mortem) |

# Team und Rollen

<!-- include: ../management/MANAGEMENT.md | from: 1. Team und Rollen | level: 1 -->

# Lebenszyklusmodell und Praktiken

<!-- include: ../management/MANAGEMENT.md | from: 2. Lebenszyklusmodell und Praktiken | level: 1 -->

# Vergleich der Entwicklungsprozesse

Die Kursbeschreibung verlangt, Prozesse wie Scrum, Extreme Programming und DevOps zu vergleichen
und kritisch zu reflektieren (§1). Die Tabelle stellt dar, welche Praktiken der Ansätze übernommen
wurden und warum. Wo der Einsatz im Repository belegt ist, steht der Nachweis dabei. Wo das nicht
geht, ergänzt das Team (⚑).

| Ansatz | Kernidee | Übernommene Praktiken | Nachweis | Nicht übernommen / kritisch |
|---|---|---|---|---|
| **Wasserfall / planbasiert** (Royce 1970) | Phasen nacheinander, vollständige Spezifikation vorab | Feste Meilensteine aus der Kursbeschreibung (P1–P7) als Rahmen | Planung und Verlauf | Keine vollständige Spezifikation vorab: Das Verhalten der Sprach-KI war erst im echten Gespräch erkennbar (DEF-010, DEF-011). |
| **Scrum** (Schwaber & Sutherland 2020) | Sprints, Product Backlog, Rollen, Reviews und Retrospektiven | User Stories mit MoSCoW-Priorität als Backlog; Inkremente mit lauffähigem Stand; Retrospektive als Post-Mortem | Anforderungsspezifikation; Inkremente laut Repository | ⚑ Sprintlänge, Daily/Weekly, Sprint-Reviews. Für ein Team mit wenig gemeinsamer Zeit ist der volle Scrum-Rahmen aufwendig. |
| **Extreme Programming** (Beck 2004) | Technische Exzellenz: Tests, kleine Releases, Pair Programming, Refactoring | Automatisierte Tests auf allen Ebenen; Regressionstest je Fehler; Coding-Standards; kleine, häufige Releases | 298 Tests; DEFECT_LOG; CODING_GUIDELINES; Deploy nach jedem Inkrement | Test-Driven Development nicht durchgängig: Der erste Testlauf mit 9 Fehlschlägen zeigt, dass Tests und Code parallel entstanden (P-01). ⚑ Pair Programming. |
| **Kanban** (Anderson 2010) | Fluss sichtbar machen, Arbeit in Bearbeitung begrenzen | ⚑ Board mit Spalten | ⚑ Board | ⚑ |
| **DevOps** (Kim et al. 2016) | Entwicklung und Betrieb verbinden, Automatisierung, schnelles Feedback aus dem Betrieb | CI bei jedem Push; reproduzierbares Deployment per Skript; Migrationen per Skript; Konfiguration nur über Umgebungsvariablen; Rückmeldungen aus dem Online-Betrieb als Fehlerquelle | `.github/workflows/ci.yml`; `scripts/migrate_remote_db.ps1`; DEPLOYMENT.md; DEF-012, DEF-013, DEF-016 | Kein automatisches Deployment aus der CI (bewusst: Migrationen müssen vorher laufen); kein Monitoring über Server-Logs hinaus. |

**Kritische Reflexion:** ⚑ Das Team bewertet hier, welche Praktiken sich bewährt haben. Aus den
Daten lassen sich drei Beobachtungen ableiten:
1. Die XP- und DevOps-Praktiken (Tests, CI, Regressionstests) haben nachweislich Fehler früh
   gefunden. Ein Beispiel ist DEF-023: Die CI fand einen Fehler, der lokal nicht auftrat.
2. Echtes Feedback aus dem Betrieb hat mehr Fehler im Zusammenspiel mit der KI aufgedeckt als jede
   Planung.
3. Ein Mangel liegt im Arbeitsfluss: Die Commits sind auf wenige Tage konzentriert. Das spricht
   gegen den gleichmäßigen Fluss, den Scrum und Kanban anstreben.

# Werkzeuge

| Aktivität | Werkzeuge | Begründung |
|---|---|---|
| Anforderungen | Markdown im Repository, Mermaid (Use-Case- und Zustandsdiagramm) | Versioniert neben dem Code; Änderungen im Diff nachvollziehbar |
| Architektur und Entwurf | Mermaid (UML, ER), ADRs in Markdown | Diagramme als Text, mit dem Code aktualisiert |
| Implementierung | Python 3.13 / FastAPI / SQLAlchemy, TypeScript / Next.js / React, Git; KI-Assistent Claude Code | ⚑ Vorkenntnisse im Team (Kursbeschreibung §3.3: vertraute Sprache wählen) |
| Test und QA | pytest, Vitest, Testing Library, Playwright (Edge), ruff, ESLint, Prettier, GitHub Actions | Automatisiert und wiederholbar auf allen Ebenen |
| Management | GitHub (Repository, Historie), `scripts/git_stats.py` (Statistik), ⚑ Board | Fortschritt und Beiträge jederzeit auswertbar |
| Betrieb | Vercel, Neon PostgreSQL, ElevenLabs, Brevo | Free-Tarife, kein Budget (ADR-07) |

**Zum Einsatz des KI-Assistenten:** Teile von Code, Tests und Dokumentation sind mit Unterstützung
des KI-Assistenten Claude Code entstanden. Das ist zum Beispiel im Review-Protokoll ausgewiesen.
⚑ Das Team beschreibt, wie der Einsatz organisiert und kontrolliert wurde (z. B. Review jeder
Änderung, Tests als Abnahme).

# Planung und Verlauf

<!-- include: ../management/MANAGEMENT.md | from: 3. Planung und Verlauf | level: 1 -->

# Konfigurationsmanagement

<!-- include: ../management/MANAGEMENT.md | from: 4. Konfigurations- und Änderungsmanagement | level: 1 -->

# Projektstatistik

Die Statistik wird mit `python scripts/git_stats.py` direkt aus der Git-Historie erzeugt und ist
damit jederzeit reproduzierbar. Der Aufwand je Teammitglied nach Aktivität ist im Kapitel „Planung
und Verlauf“ erfasst (⚑).

<!-- include: ../management/PROJECT_STATISTICS.md | level: 1 -->

## Bewertung der Statistik

<!-- include: ../management/MANAGEMENT.md | from: 5. Projektstatistik | level: 2 -->

# Risiken

<!-- include: ../management/MANAGEMENT.md | from: 6. Risiken | level: 1 -->

# Probleme und Lösungen

<!-- include: ../management/MANAGEMENT.md | from: 7. Probleme und Lösungen | level: 1 -->

# Entscheidungen mit Literatur

<!-- include: ../management/MANAGEMENT.md | from: 8. Entscheidungen mit Literatur | level: 1 -->

# Reflexion (Post-Mortem)

<!-- include: ../management/MANAGEMENT.md | from: 9. Reflexion | level: 1 -->

# Literatur {-}

<!-- include: ../management/MANAGEMENT.md | from: 10. Literatur | level: 1 -->
- Anderson, D. J. (2010): *Kanban: Successful Evolutionary Change for Your Technology Business*, Blue Hole Press.
- Beck, K. (2004): *Extreme Programming Explained*, 2. Aufl., Addison-Wesley.
- Kim, G., Humble, J., Debois, P., Willis, J. (2016): *The DevOps Handbook*, IT Revolution.
- Royce, W. W. (1970): „Managing the Development of Large Software Systems“, *Proceedings of IEEE WESCON*.
