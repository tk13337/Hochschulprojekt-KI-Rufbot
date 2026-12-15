---
file: feedback
kind: Feedback-Dokumentation
title: Dokumentation des erhaltenen Feedbacks
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

Die Kursbeschreibung verlangt, über die gesamte Projektlaufzeit Feedback von realen Kundinnen,
Kunden und Expertinnen oder Experten einzuholen (§2.2). Jede Rückmeldung soll festhalten, wer sie
gegeben hat, wie sie erhoben wurde, was herauskam und welche Konsequenz sie hatte. Außerdem soll
nachvollziehbar sein, wie Feedback zu Anforderungen und zu Änderungen am Produkt geführt hat (§2.3).
Die Abgabe verlangt eine Dokumentation des erhaltenen Feedbacks (§10). Das ist dieses Dokument.

Feedback kam aus vier Richtungen: aus Interviews mit Mitarbeitenden aus der Praxis, aus der
Vorführung bei Kommilitoninnen und Kommilitonen, aus Tests weiterer Personen und aus den eigenen
Tests der Online-Version.

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §2.2, §2.3, §7.1) | Wo in diesem Dokument |
|---|---|
| Wer hat Feedback gegeben, wie wurde es erhoben, Ergebnis, Konsequenz | Feedbackgeber; Feedback |
| Feedback kontinuierlich über die Laufzeit | Spalten „Datum“ und „Anlass“ (Projektphase) |
| Traceability Feedback → Anforderung → Umsetzung | Spalte „Umgesetzt in“; Rückverfolgbarkeit |

# Vorgehen

| Phase | Methode | Ziel | Stand |
|---|---|---|---|
| Idee und Prototyp | Interviews mit Mitarbeitenden aus der Praxis (FG-02) | Problem und Hypothesen H-1, H-2 prüfen | Durchgeführt, durchweg positiv (FB-04) |
| Prototyp und Online-Version | Vorführung bei Kommilitonen mit Gespräch (FG-03) | Gesprächsablauf, Dashboard, Akzeptanz der KI | Durchgeführt, positiv (FB-05) |
| Lauffähige Software (P6) | Selbstständige Tests der Online-Version durch weitere Personen (FG-04) | Bedienbarkeit ohne Erklärung | Durchgeführt, positiv (FB-06) |
| Lauffähige Software | Test der Online-Version in einer Fachabteilung aus der Praxis: Link an 20 Mitarbeitende und Teamleitung (FG-02) | Nutzen und Bedienbarkeit außerhalb des Teams, Übertragbarkeit | Durchgeführt, weitgehend positiv (FB-07); Frage nach Übertragbarkeit (FB-08) |
| Laufend | Tests der Online-Version durch das Team | Fehler im echten Betrieb finden | durchgeführt, siehe unten |

Für spätere, strukturierte Nutzertests mit festen Aufgaben und Fragebogen liegt ein Leitfaden in der
Testdokumentation bereit.

**Bewertung:** Die Rückmeldungen von außen haben vor allem die Grundidee bestätigt: Das Problem ist
aus der Praxis bekannt, und die KI wird akzeptiert, wenn sie offen sagt, dass sie eine KI ist und
Termine nur anfragt. Die eigenen Tests der Online-Version haben dagegen die konkreten Fehler
gefunden (DEF-012, DEF-013, DEF-016) und eine neue Anforderung ausgelöst (US-20). Die Gespräche
waren offen geführt und sind sinngemäß festgehalten; für eine belastbare Messung wären strukturierte
Tests mit Fragebogen der nächste Schritt.

**Ausblick aus dem Feedback (FB-08):** Die Teamleitung der Abteilung fragte, ob sich der Ansatz auf ein
FAQ der Firma als Text-Agent oder auf andere Fachbereiche übertragen lässt. Das liegt außerhalb dieses
Projekts. Technisch hängt der Kfz-Bezug vor allem an Inhalten (Systemprompt, Wissensbasis, Leistungskatalog,
Dringlichkeitsmuster, Fachbegriffe für die Spracherkennung); Wissenssuche, Werkzeuge und Dashboard sind
branchenneutral. Für einen Text-Chat käme eine eigene Oberfläche als weiterer Kanal hinzu.

# Feedbackgeber

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Feedbackgeber | level: 1 -->

# Erhaltenes Feedback

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Erhaltenes Feedback | level: 1 -->

# Rückmeldungen aus den Tests der Online-Version

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Bereits dokumentierte | level: 1 -->

# Rückverfolgbarkeit

Jede Feedback-ID wird in der Anforderungsspezifikation in der Spalte „Herkunft“ der betroffenen
Anforderung eingetragen. Die Traceability-Matrix führt die
Anforderung weiter bis zu den realisierenden Dateien und Tests. Für die drei bereits belegten
Rückmeldungen sieht die Kette so aus:

| Rückmeldung | Fehler | Anforderung | Umsetzung und Nachweis |
|---|---|---|---|
| Gespräch ließ sich nicht beenden | DEF-012 | Umfang: Sprachgespräch im Browser; NFR-06 (Bedienbarkeit) | Commit `ef7cdf9`; Regressionstests FE-CT-07, FE-CT-08 |
| Bot legt direkt nach dem Start auf | DEF-013 | NFR-06 (verständliche Meldungen) | Verständliche Meldung bei fehlendem Guthaben; Tests FE-UT-VOICE-01..04, FE-CT-09 |
| Neuregistrierung für Mitarbeitende funktioniert nicht richtig | DEF-016 | US-20 (neu, Herkunft „Rückmeldung Team 09.12.2026“) | Benutzerverwaltung neu gebaut; Tests USR-01..06, E2E-06 |
