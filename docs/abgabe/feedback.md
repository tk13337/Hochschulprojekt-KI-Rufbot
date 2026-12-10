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

> **Hinweis:** Es wird nur tatsächlich erhaltenes Feedback eingetragen. Gespräche mit Werkstätten,
> Präsentationsrückmeldungen und Nutzertests trägt das Team nach (⚑). Bisher belegt sind nur die
> Rückmeldungen aus den Tests der Online-Version durch das Team.

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §2.2, §2.3, §7.1) | Wo in diesem Dokument |
|---|---|
| Wer hat Feedback gegeben, wie wurde es erhoben, Ergebnis, Konsequenz | Feedbackgeber; Feedback |
| Feedback kontinuierlich über die Laufzeit | Spalten „Datum“ und „Anlass“ (Projektphase) |
| Traceability Feedback → Anforderung → Umsetzung | Spalte „Umgesetzt in“; Rückverfolgbarkeit |

# Vorgehen

| Phase | Methode | Ziel | Stand |
|---|---|---|---|
| Idee (P1/P2) | Interviews mit Werkstätten | Problem und Hypothesen H-1, H-2 prüfen | ⚑ |
| Prototyp (P3/P4) | Vorführung des Prototyps, Feedback-Runde | Gesprächsablauf und Dashboard prüfen | ⚑ |
| Lauffähige Software (P6) | Nutzertests mit Aufgaben K1–K5, M1–M5 und Fragebogen | Bedienbarkeit, Akzeptanz der KI (H-3) | ⚑ |
| Laufend | Tests der Online-Version durch das Team | Fehler im echten Betrieb finden | durchgeführt, siehe unten |

Der Leitfaden für die Nutzertests (Aufgaben, Fragebogen, Protokollvorlage) steht in der
Testdokumentation.

# Feedbackgeber

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Feedbackgeber | level: 1 -->

# Erhaltenes Feedback

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Erhaltenes Feedback | level: 1 -->

# Rückmeldungen aus den Tests der Online-Version

<!-- include: ../feedback/FEEDBACK_LOG.md | from: Bereits dokumentierte | level: 1 -->

# Rückverfolgbarkeit

Jede Feedback-ID wird in der Anforderungsspezifikation in der Spalte „Herkunft“ der betroffenen
Anforderung eingetragen und ersetzt dort die Markierung ⚑. Die Traceability-Matrix führt die
Anforderung weiter bis zu den realisierenden Dateien und Tests. Für die drei bereits belegten
Rückmeldungen sieht die Kette so aus:

| Rückmeldung | Fehler | Anforderung | Umsetzung und Nachweis |
|---|---|---|---|
| Gespräch ließ sich nicht beenden | DEF-012 | Umfang: Sprachgespräch im Browser; NFR-06 (Bedienbarkeit) | Commit `e3f982f`; Regressionstests FE-CT-07, FE-CT-08 |
| Bot legt direkt nach dem Start auf | DEF-013 | NFR-06 (verständliche Meldungen) | Verständliche Meldung bei fehlendem Guthaben; Tests FE-UT-VOICE-01..04, FE-CT-09 |
| Neuregistrierung für Mitarbeitende funktioniert nicht richtig | DEF-016 | US-20 (neu, Herkunft „Rückmeldung Team 09.12.2026“) | Benutzerverwaltung neu gebaut; Tests USR-01..06, E2E-06 |
