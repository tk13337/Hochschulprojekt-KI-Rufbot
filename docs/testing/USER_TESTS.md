# Nutzertests mit realen Personen (End-User-Tests)

**Bezug:** PR-29 (Aufgabenstellung: End-User-Tests mit realen Personen inkl. Ergebnissen und Konsequenzen), P6
**Durchführung:** Team · **Leitfaden erstellt:** 10.12.2026

> Dieses Dokument ist ein **Leitfaden mit Protokollvorlage** für strukturierte Nutzertests. Im
> Projektzeitraum wurde die Online-Version in offenen Tests und Gesprächen mit Kommilitonen und weiteren
> Personen geprüft, zuletzt von den 20 Mitarbeitenden einer Fachabteilung aus der Praxis (Feedback-Protokoll
> FB-05 bis FB-07); der Leitfaden dient der nächsten, messbaren Runde.

---

## 1. Ziel

Herausfinden, ob echte Menschen ohne Erklärung mit der Software zurechtkommen:
- **Anrufende** (Kundensicht): Webseite, Gespräch mit der Sprach-KI, Termin-Statusseite
- **Mitarbeitende** (Werkstattsicht): Dashboard – Anfragen finden, Termin bestätigen, Rückruf erledigen

## 2. Teilnehmende

| Rolle | Wer eignet sich | Anzahl (Empfehlung) |
|---|---|---|
| Kundin/Kunde | Personen außerhalb des Teams, die selbst Auto fahren | 3–5 |
| Mitarbeitende | Möglichst jemand aus einer Werkstatt oder einem Büro mit Telefonannahme | 1–3 |

Vor dem Test: Einverständnis einholen, dass Notizen gemacht werden; im Gespräch mit der KI keine echten
sensiblen Daten verwenden (Testnamen und eine Testnummer vorgeben).

## 3. Aufgaben

Die Aufgaben werden **vorgelesen, nicht erklärt**. Testleitung schaut zu, hilft nur, wenn jemand
länger als 2 Minuten feststeckt (das wird notiert). Teilnehmende sprechen laut aus, was sie denken.

### Kundensicht (https://ki-rufbot.vercel.app)

| Nr. | Aufgabe | Erfolg, wenn … |
|---|---|---|
| K1 | „Finden Sie heraus, was ein Ölwechsel kostet und wann die Werkstatt samstags geöffnet hat.“ | Preis und Öffnungszeit gefunden (Webseite oder KI) |
| K2 | „Vereinbaren Sie per Sprach-KI einen Termin für eine Inspektion nächste Woche.“ | Terminanfrage im Dashboard sichtbar, Vorgangsnummer genannt |
| K3 | „Bitten Sie um einen Rückruf, weil Ihre Bremsen quietschen.“ | Rückrufwunsch mit Name, Nummer, Grund im Dashboard |
| K4 | „Fragen Sie etwas, das die Werkstatt sicher nicht beantworten kann (z. B. Ersatzteil für ein Oldtimer-Modell).“ | KI erfindet nichts, bietet Rückruf an |
| K5 | „Schauen Sie mit Ihrer Vorgangsnummer nach, ob der Termin bestätigt ist, und sagen Sie ihn dann ab.“ | Status gefunden, Absage im Dashboard sichtbar |

### Werkstattsicht (Dashboard, Testkonto)

| Nr. | Aufgabe | Erfolg, wenn … |
|---|---|---|
| M1 | „Bestätigen Sie die neue Terminanfrage und informieren Sie den Kunden.“ | Status „Bestätigt“, Benachrichtigung protokolliert |
| M2 | „Rufen Sie den Kunden mit dem Rückrufwunsch zurück und markieren Sie ihn als erledigt.“ | Status „Erledigt“ |
| M3 | „Finden Sie alle Kontakte von Kunde X.“ | Kundenhistorie über die Suche geöffnet |
| M4 | „Drucken Sie den Plan für morgen aus.“ | Tagesplan mit richtigem Datum (Druckvorschau genügt) |
| M5 | „Ändern Sie die Öffnungszeit am Samstag auf 9–13 Uhr.“ (nur Admin) | Webseite und KI nennen die neue Zeit |

## 4. Fragen danach (Skala 1 = trifft nicht zu … 5 = trifft voll zu)

1. Ich habe mich im Gespräch mit der KI gut verstanden gefühlt.
2. Mir war jederzeit klar, dass ich mit einer KI spreche.
3. Ich würde so einen Termin anfragen, statt anzurufen.
4. (Mitarbeitende) Ich finde im Dashboard schnell, was zu tun ist.
5. Was hat Sie gestört? Was hat gefehlt? (offen)

## 5. Protokoll (pro Person ausfüllen)

```markdown
### UT-<Nr> – <Rolle>, <Datum>

| Feld | Inhalt |
|---|---|
| Person | (anonym, z. B. „Kfz-Mechatroniker, 34“) |
| Gerät / Browser | |
| Testleitung | |

| Aufgabe | Erfolg (ja/teilweise/nein) | Zeit | Beobachtung / Zitat |
|---|---|---|---|
| K1 | | | |

Fragebogen: 1: _ 2: _ 3: _ 4: _
Offene Antworten:

**Konsequenzen:** (z. B. „Bot fragt Telefonnummer zu schnell ab → Prompt angepasst, siehe Commit …“)
```

## 6. Auswertung (nach allen Tests)

| Befund | Anzahl Personen | Konsequenz | Umgesetzt (Commit / Issue) |
|---|---|---|---|
| | | | |

Befunde, die Fehler sind, kommen zusätzlich ins [DEFECT_LOG.md](DEFECT_LOG.md); Änderungswünsche als
Anforderung mit Herkunft „Nutzertest UT-…“ in die Anforderungen.
