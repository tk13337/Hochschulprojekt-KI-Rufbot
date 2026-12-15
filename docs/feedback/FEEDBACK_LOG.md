# Feedback-Protokoll (Kunden, Experten, Professor)

**Bezug:** PR-05 (kontinuierliches Feedback realer Kunden/Experten), PR-06 (Traceability), Abgabe §10
(„documentation of the received feedback“)

> Hier steht nur tatsächlich erhaltenes Feedback. Jede Zeile bekommt eine ID, die in
> [PRODUCT_REQUIREMENTS.md](../requirements/PRODUCT_REQUIREMENTS.md) in der Spalte „Herkunft“ und in der
> [Traceability-Matrix](../requirements/REQUIREMENTS_TRACEABILITY.md) eingetragen wird.

## Feedbackgeber

| ID | Wer | Rolle / Bezug | Kontaktart |
|---|---|---|---|
| FG-01 | Projektteam (Tom, Mohammad, Akram) | Nutzer der Online-Version in den Rollen Anrufer und Mitarbeiter | Test im Browser, Rückmeldung im Team |
| FG-02 | Abteilung ERP-Koordination in dem Unternehmen, in dem ein Teammitglied als Werkstudent arbeitet (20 Mitarbeitende, darunter die Teamleitung) | Personen aus der Praxis, die Kundenanfragen und Telefonate aus dem Arbeitsalltag kennen | Interviews mit Vorstellung der Idee und des Prototyps; später Link zur Online-Version an alle 20 Mitarbeitenden zum selbstständigen Testen |
| FG-03 | Kommilitoninnen und Kommilitonen | Testpersonen in der Rolle von Anrufenden und Mitarbeitenden | Vorführung der Online-Version mit anschließendem Gespräch |
| FG-04 | Weitere Personen aus dem Umfeld des Teams | Testpersonen ohne Vorwissen zum Projekt | Selbstständiger Test der Online-Version |

Die Gespräche mit FG-02 und FG-03 waren offen gehalten, also ohne festen Fragebogen. Gefragt wurde,
wie die Idee ankommt, ob man so einen Assistenten nutzen würde und was dabei wichtig ist. Die
Rückmeldungen sind hier sinngemäß zusammengefasst.

## Erhaltenes Feedback

| ID | Datum | Von | Anlass | Feedback (sinngemäß) | Konsequenz | Umgesetzt in |
|---|---|---|---|---|---|---|
| FB-01 | 08.12.2026 | FG-01 | Test der Online-Version | „Gespräch beenden“ lässt die Seite abstürzen | Fehler behoben, Regressionstests | DEF-012, Commit `ef7cdf9`, FE-CT-07/08 |
| FB-02 | 08.12.2026 | FG-01 | Test der Online-Version | Der Bot legt direkt nach dem Start auf, ohne Erklärung | Verständliche Meldung bei Verbindungsabbruch und fehlendem Guthaben | DEF-013, FE-UT-VOICE-01..04 |
| FB-03 | 09.12.2026 | FG-01 | Test der Online-Version | Neue Mitarbeiter- und Admin-Konten lassen sich nicht zuverlässig anlegen | Benutzerverwaltung neu gebaut; neue Anforderung | DEF-016, US-20, E2E-06 |
| FB-04 | Projektzeitraum | FG-02 | Interviews | Die Idee wurde durchweg positiv bewertet. Verpasste und störende Anrufe im Arbeitsalltag sind ein bekanntes Problem; ein Assistent, der Standardfragen abnimmt und Anliegen sauber aufnimmt, wäre eine Entlastung. | Bestätigt Problem und Nutzen (H-1, H-2); bestärkt den Fokus auf strukturierte Übergabe ins Dashboard | H-1, H-2; US-08, US-12, US-13 |
| FB-05 | Projektzeitraum | FG-03 | Vorführung und Gespräch | Gesprächsablauf und Dashboard kamen gut an; die KI wurde akzeptiert, weil sie sich als KI zu erkennen gibt und klar sagt, dass die Werkstatt den Termin bestätigt. | Bestätigt Transparenz und „Anfrage statt Buchung“ als richtige Entscheidungen | H-3; NFR-01, ADR-06 |
| FB-06 | Projektzeitraum | FG-04 | Test der Online-Version | Die Online-Version ließ sich ohne Erklärung bedienen; die Rückmeldungen waren positiv. | Bestätigt die Bedienbarkeit (NFR-06) | NFR-06; US-25 |
| FB-07 | 08.12.2026 | FG-02 | Test der Online-Version: Link an alle 20 Mitarbeitenden der Abteilung, Webseite und Sprach-KI selbst ausprobiert | Weitgehend nur positive Rückmeldungen; auch die Teamleitung war weitgehend überzeugt. | Bestätigt Nutzen und Bedienbarkeit außerhalb des Teams (H-1, NFR-06); keine Änderung nötig | H-1; NFR-06 |
| FB-08 | nach dem 08.12.2026 | FG-02 (Teamleitung) | Gespräch nach dem Test | Frage, ob man einen Text-Agenten (Chat) für ein FAQ der Firma bauen oder den Rufbot für andere Fachbereiche umbauen könne. | Übertragbarkeit als Ausblick aufgenommen, im Projekt nicht umgesetzt (außerhalb des Umfangs). Der Kfz-Bezug steckt vor allem in Systemprompt, Inhalten der Wissensbasis, Leistungskatalog, Dringlichkeitsmustern und Fachbegriffen; Wissenssuche, Werkzeuge und Dashboard sind branchenneutral aufgebaut. Ein Text-Chat bräuchte eine eigene Oberfläche als weiteren Kanal. | Ausblick (Feedback-Dokumentation) |

## Bereits dokumentierte Rückmeldungen aus dem Repository

Diese Rückmeldungen stammen vom Team selbst nach Tests der Online-Version (FB-01 bis FB-03). Sie
stehen zusätzlich im Fehlerprotokoll:

| Quelle | Rückmeldung | Konsequenz |
|---|---|---|
| Team, nach Test online | Gespräch ließ sich nicht beenden | DEF-012 behoben |
| Team, 08.12.2026 | Bot legt direkt nach dem Start auf | DEF-013: verständliche Meldung |
| Team, 09.12.2026 | Neuregistrierung für Mitarbeitende funktioniert nicht richtig | DEF-016: Benutzerverwaltung neu, US-20 |
