---
file: requirements
kind: Anforderungsdokumentation
title: Anforderungsspezifikation
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

## Ausgangslage

Kleine Kfz-Werkstätten erhalten einen großen Teil ihrer Aufträge per Telefon. Gleichzeitig arbeiten
fast alle Mitarbeitenden in der Werkstatt und können nicht jederzeit abheben. Anrufende erreichen
niemanden und versuchen es bei einem anderen Betrieb. Wer doch abhebt, wird aus der Arbeit
gerissen, um Standardfragen zu Öffnungszeiten oder Preisen zu beantworten.

Das Projekt **KI-Rufbot** entwickelt dafür einen KI-Telefonassistenten. Er beantwortet
Standardfragen aus einer von der Werkstatt gepflegten Wissensbasis. Terminwünsche und
Rückrufbitten nimmt er strukturiert auf und übergibt sie an ein Dashboard. Dort entscheiden die
Mitarbeitenden. Als Beispielunternehmen dient die fiktive Werkstatt *NordWerk Kfz-Service*.

## Ziel und Aufbau des Dokuments

Dieses Dokument beschreibt die Anforderungen an den KI-Rufbot so, dass Außenstehende sie
verstehen, umsetzen und prüfen können. Es ist das Hauptergebnis der Rolle „Anforderungen“ laut
Kursbeschreibung (§3.1) und enthält:
- **(a)** die Beschreibung, wie Requirements Engineering und Feedback-Erhebung durchgeführt wurden
  (Kapitel „Produktidee und Hypothesen“ und „Vorgehen“)
- **(b)** die Dokumentation der Anforderungen inklusive ihrer Herkunft. Die Anforderungen stehen in
  mehreren, einander ergänzenden Formen: Use Cases mit Diagramm und Ablaufbeschreibungen,
  User Stories mit Akzeptanzkriterien, nichtfunktionale Anforderungen, Gesprächsszenarien und ein
  Zustandsmodell.

Zum Schluss zeigt das Dokument, wie die Anforderungen validiert und bis in Code und Tests verfolgt
werden.

Die Vorgaben der Lehrveranstaltung an Prozess und Dokumentation sind keine Produktanforderungen.
Sie werden getrennt geführt (Repository: `docs/requirements/PROFESSOR_REQUIREMENTS.md`). Ihre
Erfüllung ist im Anhang nachgewiesen.

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §7.1 und §8) | Wo in diesem Dokument |
|---|---|
| Anforderungen so detailliert, dass Außenstehende sie verstehen und umsetzen könnten; mehr als 10–12 abstrakte User Stories | Funktionale Anforderungen: 44 User Stories mit messbaren Akzeptanzkriterien; Use-Case-Beschreibungen; Glossar |
| Rationale (Warum gibt es die Anforderung?) | Feld „Rationale“ jeder User Story und jeder nichtfunktionalen Anforderung |
| Geeignete Notation; Anforderungen testbar | Vorgehen → Notation und Dokumentationsformen; Spalte „Tests“ je Anforderung |
| Stakeholder klar; Pre-Traceability inkl. Feedback-Herkunft | Stakeholder; Felder „SH“ und „Herkunft“ je Anforderung; Rückverfolgbarkeit |
| Mehrere, komplementäre Dokumentationsformen | Use-Case-Diagramm, Use-Case-Beschreibungen, User Stories, NFR, Gesprächsszenarien, Zustandsdiagramm |
| Anforderungen aktiv erhoben und validiert | Produktidee und Hypothesen; Vorgehen → Erhebung, Feedback, Validierung; Validierung und Rückverfolgbarkeit |

# Produktidee und Hypothesen

Die Kursbeschreibung verlangt, zu Beginn Problem, Zielgruppe, Wertversprechen und Hypothesen klar
zu formulieren (§2.1). Die folgenden Abschnitte halten diese Grundlage fest, aus der alle weiteren
Anforderungen abgeleitet sind.

## Problem und Zielgruppe

| | |
|---|---|
| **Problem** | Kleine Werkstätten verpassen Anrufe, weil alle Mitarbeitenden in der Werkstatt arbeiten. Wer abhebt, wird bei der Arbeit unterbrochen, häufig für Standardfragen. |
| **Zielgruppe (Kundensegment)** | Kleine Kfz-Werkstätten ohne eigene Telefonzentrale, in denen die Mitarbeitenden selbst das Telefon annehmen. |
| **Nutzende** | Mitarbeitende im Service (Dashboard), Inhaberin/Inhaber (Verwaltung, Auswertung) und anrufende Kundinnen und Kunden (Gespräch, Statusseite). |

## Wertversprechen (Value Proposition)

- **Für die Werkstatt:** Kein Anruf geht mehr verloren. Standardfragen beantwortet die KI rund um
  die Uhr. Terminwünsche und Rückrufbitten kommen strukturiert im Dashboard an.
  Die Entscheidung über Termine bleibt beim Menschen.
- **Für Anrufende:** Sie bekommen sofort eine Auskunft ohne Warteschleife und erreichen jemanden auch
  außerhalb der Öffnungszeiten. Mit der Vorgangsnummer können sie den Termin selbst prüfen,
  absagen oder ändern.

## Hypothesen

Die Idee beruht auf Annahmen, die nicht selbstverständlich sind. Sie wurden als prüfbare Hypothesen
formuliert und im Projekt mit realen Personen und dem Prototyp geprüft. Die Feedback-IDs verweisen
auf das Feedback-Protokoll.

| ID | Hypothese | Wie prüfbar | Stand der Prüfung |
|---|---|---|---|
| H-1 | Werkstätten verpassen regelmäßig Anrufe und verlieren dadurch Aufträge. | Interviews mit Mitarbeitenden aus der Praxis | Gestützt: Problem in den Interviews durchweg bestätigt (FB-04), Nutzen beim Test in der Fachabteilung bestätigt (FB-07) |
| H-2 | Ein großer Teil der Anrufe sind Standardfragen (Öffnungszeiten, Preise, Termine). | Interviews, Auswertung der Gesprächskategorien in der Statistik | Gestützt durch die Interviews (FB-04); die Statistik (US-23) kann es im Betrieb messen |
| H-3 | Anrufende akzeptieren eine KI, wenn sie sich als solche zu erkennen gibt. | Vorführung und Tests mit Kommilitonen und weiteren Personen | Gestützt: KI wurde akzeptiert, Transparenz positiv bewertet (FB-05, FB-06) |
| H-4 | Eine Sprach-KI kann Termin- und Rückrufwünsche vollständig und korrekt aufnehmen, wenn die Regeln im Backend statt im Prompt liegen. | Echte Gesprächstests, Akzeptanztests | Teilweise bestätigt: MT-VOICE-01 „bestanden mit Mängeln“, Mängel behoben (DEF-010, DEF-011); Nachtest MT-VOICE-02 offen |
| H-5 | Das System lässt sich ohne laufende Kosten betreiben. | Online-Betrieb im Free-Tarif | Bestätigt: Online-Version auf Vercel und Neon im Free-Tarif (NFR-07) |

# Vorgehen

## Erhebung

Die Anforderungen wurden aus mehreren Quellen gewonnen. Jede Anforderung nennt ihre Herkunft in
einer eigenen Spalte (Pre-Traceability):

| Quelle | Beschreibung | Kennzeichnung |
|---|---|---|
| Produktidee und Problemanalyse | Ausgangsproblem verpasster Anrufe, Zielgruppe kleine Werkstätten | „Produktidee Team“ |
| Rückmeldungen von Kunden und Experten | Gespräche und Präsentationen im Semester | Feedback-ID `FB-…` aus dem Feedback-Protokoll |
| Tests mit dem Prototyp | Beobachtungen aus echten Gesprächen mit der Sprach-KI | Fehler-ID `DEF-…` |
| Nutzung der Online-Version | Rückmeldungen nach Nutzung der Online-Version | Fehler-ID bzw. Datum der Team-Entscheidung |
| Rechtliche Rahmenbedingungen | DSGVO, Transparenzpflicht der EU-KI-Verordnung | Stakeholder SH-4 |

Rückmeldungen realer Personen stehen mit ID im Feedback-Protokoll: Interviews mit Mitarbeitenden aus
der Praxis, die Vorführung bei Kommilitonen, Tests weiterer Personen und die eigenen Tests der
Online-Version.

## Feedback von realen Personen

Feedback wird über die gesamte Laufzeit eingeholt, nicht nur zu Beginn (Kursbeschreibung §2.2).
Jede Rückmeldung wird im Feedback-Protokoll (eigenes Abgabedokument) mit denselben vier Angaben
festgehalten:

| Angabe | Inhalt |
|---|---|
| **Wer** | Rolle bzw. Bezug zur Zielgruppe (z. B. „Werkstattinhaber“), ohne sensible personenbezogene Daten |
| **Wie** | Interview, Test des Prototyps, Umfrage, Rückmeldung in einer Präsentation |
| **Ergebnis** | Was gesagt bzw. beobachtet wurde, sinngemäß |
| **Konsequenz** | Neue oder geänderte Anforderung (ID), Änderung am Produkt (Commit) oder begründete Ablehnung |

Die Kette **Feedback → Anforderung → Umsetzung** ist damit in beide Richtungen nachvollziehbar.
Das Feedback-Protokoll nennt die abgeleitete Anforderung. Die Anforderung nennt in „Herkunft“ die
Feedback-ID. Die Traceability-Matrix nennt die realisierenden Dateien und Tests.

| Projektphase | Was mit realen Personen geprüft wird |
|---|---|
| Idee (P1/P2) | Problem und Hypothesen H-1, H-2 – Interviews mit Mitarbeitenden aus der Praxis (FB-04) |
| Prototyp (P3/P4) | Gesprächsablauf und Dashboard – Vorführung bei Kommilitonen (FB-05) und echte Gesprächstests im Team |
| Lauffähige Software (P6) | Bedienbarkeit – Tests der Online-Version durch weitere Personen (FB-06) und durch eine Fachabteilung mit 20 Mitarbeitenden (FB-07) |

## Notation und Dokumentationsformen

Die Anforderungen werden in mehreren Formen beschrieben, weil jede Form eine andere Frage gut
beantwortet:

| Form | Beantwortet | Begründung |
|---|---|---|
| **Use-Case-Diagramm (UML)** | Wer nutzt das System wofür, welche externen Systeme sind beteiligt? | Überblick über Akteure und Systemgrenze auf einer Seite |
| **Use-Case-Beschreibungen** | Wie läuft ein Anwendungsfall Schritt für Schritt ab, was passiert bei Abweichungen? | Haupt- und Alternativabläufe für die kritischen Fälle |
| **User Stories mit Akzeptanzkriterien** | Was braucht wer, und warum? Wann ist es erfüllt? | Nutzerperspektive, messbar und testbar (Cohn 2004) |
| **Nichtfunktionale Anforderungen** | Welche Qualitäten muss das System haben? | Sicherheit, Datenschutz und Kosten sind hier entscheidend |
| **Gesprächsszenarien** | Wie soll sich die KI in typischen Anrufen verhalten? | Das Verhalten eines Sprachagenten lässt sich am besten an Beispielen festlegen |
| **Zustandsdiagramm (UML)** | Welche Statuswechsel einer Terminanfrage sind erlaubt? | Eindeutige Regeln für den wichtigsten Geschäftsprozess |

Jede Anforderung hat eine eindeutige ID: `UC-` für Use Cases, `US-` für User Stories, `NFR-` für
nichtfunktionale Anforderungen, `GS-` für Gesprächsszenarien und `SH-` für Stakeholder. Dieselben IDs
tauchen in Architektur, Code-Kommentaren und Testfällen wieder auf. Die Priorität folgt der
MoSCoW-Methode (Clegg & Barker 1994):
- **M** = Muss (ohne diese Anforderung ist das Produkt nicht nutzbar)
- **S** = Soll
- **K** = Kann

## Validierung

Anforderungen gelten als validiert, wenn sie die drei folgenden Prüfungen bestanden haben:
1. **Review:** Prüfung nach der Checkliste „Anforderungen“ der Review-Richtlinien. Die Kriterien sind eindeutige ID, Rationale, Testbarkeit, Herkunft und Widerspruchsfreiheit.
2. **Prototyp:** Das Verhalten wurde in echten Gesprächen und in der Online-Version beobachtet. Abweichungen führten zu neuen oder präzisierten Anforderungen, z. B. US-13 nach DEF-010 und DEF-011 oder US-20 nach DEF-016.
3. **Automatisierte Akzeptanztests:** Jede Muss-Anforderung ist durch mindestens einen automatisierten Test abgesichert (Kapitel „Validierung und Rückverfolgbarkeit“).

# Ziel und Abgrenzung

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 1. Ziel und Abgrenzung | level: 1 -->

# Stakeholder und Begriffe

## Stakeholder

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 2. Stakeholder | level: 2 -->

## Glossar

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 3. Glossar | level: 2 -->

# Use Cases

Das Use-Case-Diagramm zeigt die vier Akteursgruppen und die zwei externen Systeme:
- **Akteure:** Anrufende, Mitarbeitende, Administratorinnen und Administratoren sowie die Sprach-KI.
- **Externe Systeme:** die Sprach-KI von ElevenLabs und der E-Mail-Dienst Brevo.

Administratorinnen und Administratoren erben alle Anwendungsfälle der Mitarbeitenden. Die
anschließenden Beschreibungen gehen auf die drei geschäftskritischen Anwendungsfälle ein:
Termin anfragen, Terminanfrage bearbeiten und Selbstbedienung über die Statusseite.

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 4. Use Cases | level: 1 -->

# Funktionale Anforderungen (User Stories)

Die 44 User Stories sind in drei Epics gegliedert:
- E1: Kundensicht im Gespräch mit der KI
- E2: Bearbeitung im Dashboard
- E3: Verwaltung und Auswertung

Jede Story nennt:
- **Akzeptanzkriterien:** messbar, z. B. Statuswerte, Fehlercodes oder Grenzwerte
- **Rationale:** warum es die Anforderung gibt
- **Stakeholder** (SH-…) und **Herkunft**
- **Priorität** nach MoSCoW
- **Tests:** die automatisierten Testfälle, die die Kriterien prüfen (Katalog in der Testdokumentation)

Alle Stories sind umgesetzt und durch Tests abgesichert.

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 5. User Stories | level: 1 | cards: 6 -->

# Nichtfunktionale Anforderungen

Die nichtfunktionalen Anforderungen sind so formuliert, dass sie überprüfbar sind. Sie nennen
konkrete Grenzwerte (z. B. 10 Gesprächsstarts pro Stunde und IP, 90 Tage Löschfrist) oder ein
beobachtbares Verhalten.

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 6. Nichtfunktionale Anforderungen | level: 1 | cards: 6 -->

# Gesprächsszenarien

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 7. Gesprächsszenarien | level: 1 -->

# Zustandsmodell der Terminanfrage

Die Terminanfrage ist das zentrale Geschäftsobjekt. Ihr Lebenszyklus ist als UML-Zustandsdiagramm
festgelegt. Das Modell setzt die Grundentscheidung um, dass verbindliche Zusagen grundsätzlich
Mitarbeitende geben (NFR-02). Einzige Ausnahme sind Routineleistungen, die die Werkstatt für die
Direktbuchung freigegeben hat (US-26).

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 8. Zustandsmodell Terminanfrage | level: 1 -->

# Validierung und Rückverfolgbarkeit

## Erhebungs- und Validierungsmaßnahmen

<!-- include: ../requirements/PRODUCT_REQUIREMENTS.md | from: 9. Erhebung und Validierung | level: 2 -->

## Rückverfolgbarkeit Anforderung → Umsetzung → Test

Die folgende Matrix verfolgt jede Anforderung bis zur Komponente, zu den Quelldateien und zu den
Testfällen. Damit lässt sich in beide Richtungen prüfen: Ist jede Anforderung umgesetzt und
getestet? Gehört jeder Test zu einer Anforderung? Dateipfade: `be/` steht für `backend/app/`, `fe/`
für `frontend/`.

<!-- include: ../requirements/REQUIREMENTS_TRACEABILITY.md | from: 1. Produktanforderungen | level: 2 -->

# Fazit

Die Anforderungen an den KI-Rufbot sind in sechs Formen dokumentiert, die sich ergänzen:
- Use-Case-Diagramm und Use-Case-Beschreibungen
- 44 User Stories
- 10 nichtfunktionale Anforderungen
- 11 Gesprächsszenarien
- ein Zustandsmodell

Jede Anforderung hat eine ID, eine Begründung, Stakeholder, Herkunft und Priorität. Sie ist durch
Akzeptanzkriterien testbar. Die Rückverfolgbarkeit reicht von der Herkunft über die Umsetzung bis
zum automatisierten Test.

Bei der Validierung haben vor allem die echten Gespräche mit dem Prototyp Anforderungen geschärft.
Zwei Beispiele:
- Ein Gespräch muss offen bleiben, solange eine Anfrage nicht bearbeitet ist (US-13).
- Die Benutzerverwaltung musste neu gefasst werden (US-20).

Die Interviews und Tests mit realen Personen haben die Grundannahmen H-1 bis H-3 gestützt. Als
nächster Schritt bieten sich strukturierte Nutzertests mit Fragebogen an, um Akzeptanz und
Bedienbarkeit auch messbar zu belegen.

# Literatur {-}

- Clegg, D., Barker, R. (1994): *Case Method Fast-Track: A RAD Approach*, Addison-Wesley (MoSCoW-Priorisierung).
- Cockburn, A. (2001): *Writing Effective Use Cases*, Addison-Wesley.
- Cohn, M. (2004): *User Stories Applied*, Addison-Wesley.
- Pohl, K., Rupp, C. (2021): *Basiswissen Requirements Engineering*, 5. Aufl., dpunkt.
- Object Management Group (2017): *Unified Modeling Language (UML) 2.5.1*.
- Verordnung (EU) 2016/679 (DSGVO), Art. 5, 25.
- Verordnung (EU) 2024/1689 (KI-Verordnung), Art. 50.

# Anhang: Nachweis der Vorgaben der Lehrveranstaltung {-}

<!-- include: ../requirements/REQUIREMENTS_TRACEABILITY.md | from: 2. Vorgaben des Professors | level: 1 -->
