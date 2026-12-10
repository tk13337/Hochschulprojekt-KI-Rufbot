# Richtlinien für Reviews und Inspektionen

**Projekt:** KI-Rufbot · **Stand:** 10.12.2026
**Autorinnen/Autoren:** _(Team trägt Namen und Anteile in % ein)_
**Bezug:** PR-17 (Review-/Inspektions-Guidelines), Bewertungskriterium „Reviews & Inspektionen“

Reviews finden Fehler, die Tests nicht finden: unklare Anforderungen, falsche Annahmen im Entwurf,
schwer lesbarer Code, Datenschutzlücken, falsche Dokumentation. Ergebnisse werden in
[REVIEW_LOG.md](REVIEW_LOG.md) festgehalten; echte Fehler zusätzlich im [DEFECT_LOG.md](DEFECT_LOG.md).

---

## 1. Ablauf

| Schritt | Was | Wer |
|---|---|---|
| 1. Planen | Prüfgegenstand festlegen (Datei, Dokument, Commit, Gesprächsprotokoll), passende Checkliste wählen | Autorin/Autor |
| 2. Vorbereiten | Gutachter liest allein mit Checkliste, notiert Befunde mit Fundstelle | 1–2 Gutachter (nicht die Autorin/der Autor) |
| 3. Besprechen | Kurz (max. 30 min): jeder Befund wird bewertet und entschieden | Autorin/Autor + Gutachter |
| 4. Nacharbeiten | Befunde beheben; Fehler mit Testfall absichern | Autorin/Autor |
| 5. Abschließen | Gutachter prüft die Nacharbeit, Eintrag in `REVIEW_LOG.md` | Gutachter |

**Wann wird geprüft?**
- Jede neue Funktion vor dem Merge/Push auf `main` (Code-Review, Checkliste C)
- Jedes Abgabedokument vor der Abgabe (Checklisten A, B, T)
- Nach jedem echten Sprachgespräch eines Nutzertests (Checkliste G)

**Bewertung eines Befunds**

| Schwere | Bedeutung | Konsequenz |
|---|---|---|
| **Kritisch** | Falsches Verhalten, Datenverlust, Sicherheits- oder Datenschutzproblem | Muss vor Abgabe/Push behoben werden; Eintrag im Fehlerprotokoll + Regressionstest |
| **Mittel** | Funktioniert, aber irreführend, schwer wartbar oder unvollständig | Beheben oder begründet zurückstellen |
| **Gering** | Stil, Formulierung, kleine Verbesserung | Nach Ermessen |

Entscheidungen: **behoben** · **zurückgestellt (mit Begründung)** · **kein Fehler (mit Begründung)**.

---

## 2. Checklisten

### A – Anforderungen (`docs/requirements/`)

- [ ] Jede Anforderung hat eine eindeutige ID, Priorität, Stakeholder und Rationale („warum?“).
- [ ] Jede Anforderung ist **testbar**: Akzeptanzkriterien sind messbar (Werte, Status, Meldungen).
- [ ] Die Herkunft ist angegeben (Team-Idee, Feedback mit ID, Vorgabe des Professors).
- [ ] Keine Widersprüche zwischen User Stories, Use Cases und Gesprächsszenarien.
- [ ] Begriffe sind einheitlich (Glossar: z. B. „Terminanfrage“ ≠ „bestätigter Termin“).
- [ ] Für jede Muss-Anforderung gibt es einen Testfall (Traceability-Matrix).
- [ ] Außenstehende ohne Projektwissen verstehen die Anforderung.

### B – Architektur und Entwurf (`docs/architecture/`)

- [ ] Jede Komponente im Diagramm existiert im Code (und umgekehrt).
- [ ] Schnittstellen zwischen Komponenten sind benannt (REST-Endpunkt, Funktionsaufruf, externer Dienst).
- [ ] Diagramme nutzen UML korrekt und einheitlich (Pfeilrichtungen, Multiplizitäten, Lebenslinien).
- [ ] Jede wichtige Entscheidung hat eine Begründung mit Alternativen und Quelle (ADR).
- [ ] Datenmodell (ER-Diagramm) stimmt mit Modellen und Migrationen überein.
- [ ] Prinzipien erkennbar: Schichten, lose Kopplung (externe Dienste hinter Schnittstellen), hohe Kohäsion.

### C – Code

**Korrektheit**
- [ ] Macht der Code, was Anforderung/Ticket verlangt? Randfälle (leer, ungültig, doppelt, Vergangenheit)?
- [ ] Fehler werden fachlich gemeldet (`DomainError`) statt zu Abstürzen (HTTP 500) zu führen.
- [ ] Statuswechsel nur laut Zustandsautomat; Zeitfenster werden freigegeben, wenn nötig.

**Sicherheit und Datenschutz**
- [ ] Jeder neue Endpunkt verlangt Anmeldung (`CurrentUser`/`AdminUser`), außer er ist bewusst öffentlich.
- [ ] Keine Geheimnisse im Code, in Logs, in Antworten oder im Frontend (`NEXT_PUBLIC_`).
- [ ] Eingaben über Pydantic-Schemas validiert; Suchmuster maskiert; keine SQL-Zeichenketten.
- [ ] Personenbezogene Daten: nur so viel wie nötig, von der Löschfrist erfasst, nicht im Export ohne Grund.
- [ ] Öffentliche Endpunkte verraten nicht, ob ein Datensatz existiert (gleiche Fehlermeldung).

**Wartbarkeit**
- [ ] Logik in `services/`, Routen dünn; keine doppelte Logik.
- [ ] Docstring bzw. Kopfkommentar vorhanden und **stimmt mit dem Code überein**.
- [ ] Namen sprechend, keine auskommentierten Altlasten, keine magischen Zahlen ohne Konstante.
- [ ] Lint, Format, Typen und Tests grün (lokal und in GitHub Actions).

**Tests**
- [ ] Neue Funktion hat Tests mit ID; Fehlerbehebung hat Regressionstest.
- [ ] Tests unabhängig von Rechner, Zeitzone, Reihenfolge und echten Diensten (siehe DEF-023, DEF-015).

**Oberfläche**
- [ ] Bedienbar mit Tastatur; Eingaben beschriftet; Status nicht nur über Farbe.
- [ ] Funktioniert auf dem Handy (kein seitliches Scrollen).
- [ ] Verständliche deutsche Meldungen bei Fehlern und Erfolg.

### T – Testdokumentation

- [ ] Jeder Testfall hat ID, Eingabe und erwartetes Ergebnis.
- [ ] Ergebnisse stammen aus echten Läufen (Datum, Umgebung, Anzahl bestanden/fehlgeschlagen).
- [ ] Jeder Fehler im Fehlerprotokoll hat Reproduktion, Ursache, Behebung und Nachtest.

### G – Gesprächsprotokoll der Sprach-KI (nach echten Gesprächen)

- [ ] Hat sich der Bot als KI zu erkennen gegeben?
- [ ] Wurden nur Informationen aus der Wissensbasis genannt (nichts erfunden, keine Preise geraten)?
- [ ] Wurde ein Termin als **Anfrage** aufgenommen, nicht als feste Buchung zugesagt?
- [ ] Wurden Name und Telefonnummer vollständig erfragt und bestätigt?
- [ ] Stimmen Zusammenfassung und Kategorie im Dashboard mit dem Gespräch überein?
- [ ] Wurde das Gespräch sauber beendet (Ende im Dashboard sichtbar)?

---

## 3. Vorlage für einen Review-Eintrag

```markdown
## RV-<Nr> – <Prüfgegenstand>

| Feld | Inhalt |
|---|---|
| Datum | TT.MM.JJJJ |
| Gegenstand | Dateien / Dokument / Commit |
| Checkliste | A / B / C / T / G |
| Autorin/Autor | |
| Gutachter | |
| Aufwand | Vorbereitung … min, Besprechung … min |

| Nr. | Fundstelle | Befund | Schwere | Entscheidung |
|---|---|---|---|---|
| 1 | | | | |

**Ergebnis:** freigegeben / freigegeben nach Nacharbeit / erneutes Review nötig
```
