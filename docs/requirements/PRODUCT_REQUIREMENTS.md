# Anforderungen an den KI-Rufbot

**Projekt:** KI-Rufbot für NordWerk Kfz-Service (fiktives Beispielunternehmen) · **Stand:** 10.12.2026 · **Version:** 1.0
**Autorinnen/Autoren:** _(Team trägt Namen und Anteile in % ein)_
**Bezug:** PR-01 bis PR-06; Vorgaben des Professors stehen getrennt in [PROFESSOR_REQUIREMENTS.md](PROFESSOR_REQUIREMENTS.md)

> **Zur Herkunft:** Die Spalte „Herkunft“ nennt, woher eine Anforderung stammt: aus der Produktidee
> des Teams, aus Fehlern beim Testen (`DEF-…`) oder aus Rückmeldungen realer Personen (`FB-…` im
> Feedback-Protokoll).

**Inhalt**
1. Ziel und Abgrenzung · 2. Stakeholder · 3. Glossar · 4. Use Cases · 5. User Stories ·
6. Nichtfunktionale Anforderungen · 7. Gesprächsszenarien · 8. Zustandsmodell Terminanfrage ·
9. Erhebung und Validierung · 10. Rückverfolgbarkeit

---

## 1. Ziel und Abgrenzung

**Problem:** Kleine Kfz-Werkstätten verpassen Anrufe, weil alle in der Werkstatt arbeiten. Anrufende
erreichen niemanden, Termine und Aufträge gehen verloren, und die Mitarbeitenden werden bei der Arbeit
ständig vom Telefon unterbrochen.

**Ziel:** Ein KI-Telefonassistent beantwortet Standardfragen, nimmt Terminanfragen und Rückrufwünsche
strukturiert auf und übergibt sie in ein Dashboard. Mitarbeitende entscheiden über Termine. Nur
Routineleistungen, die die Werkstatt ausdrücklich freigegeben hat (z. B. Reifen- und Ölwechsel), bucht
der Assistent bei freiem Zeitfenster direkt verbindlich (US-26).

| Im Umfang | Nicht im Umfang (bewusst) |
|---|---|
| Sprachgespräch im Browser (Web-Anruf) mit KI | Echte Telefonnummer (Kosten, Rufnummernbestellung – nur nach Zustimmung des Teams) |
| Wissensbasis, Terminanfragen, Rückrufe, Kalender | Anbindung an Werkstattsoftware/Warenwirtschaft |
| Dashboard für Mitarbeitende, Benutzerverwaltung | Online-Bezahlung, Rechnungen |
| Webseite und Termin-Statusseite für Kunden | SMS-Versand (vorbereitet, kein Anbieter) |
| E-Mail-Benachrichtigungen | Mehrere Standorte / Mandanten |

## 2. Stakeholder

| ID | Stakeholder | Interesse / Ziel | Einfluss |
|---|---|---|---|
| SH-1 | **Werkstattinhaber/in** (Admin) | Keine verpassten Aufträge, weniger Unterbrechungen, Überblick über Auslastung | Hoch – entscheidet über Einsatz |
| SH-2 | **Mitarbeitende im Service** | Anfragen schnell finden und bearbeiten, wenig Tipparbeit | Hoch – tägliche Nutzung |
| SH-3 | **Anrufende Kundinnen und Kunden** | Sofort Auskunft, Termin ohne Warteschleife, wissen woran sie sind | Mittel – entscheiden über Akzeptanz |
| SH-4 | **Datenschutz (DSGVO)** | Datensparsamkeit, Transparenz über KI, Löschung | Hoch – rechtliche Vorgabe |
| SH-5 | **Hochschule / Prof. Petersen** | Nachvollziehbarer Entwicklungsprozess, Qualität | Hoch – Bewertung |
| SH-6 | **Entwicklungsteam** | Wartbare, testbare Software ohne laufende Kosten | Mittel |

## 3. Glossar

| Begriff | Bedeutung |
|---|---|
| **Terminanfrage** | Wunsch nach einem Termin. Noch **kein** fester Termin, bis ein Mitarbeiter bestätigt. |
| **Zeitfenster** | Konkreter Zeitraum im Kalender (Standard 60 min), der reserviert oder bestätigt sein kann. |
| **Vorgangsnummer** | Eindeutige Nummer einer Terminanfrage, z. B. `NW-48213`, für die Statusseite. |
| **Rückrufwunsch** | Bitte um Rückruf mit Name, Telefonnummer, Grund und optionaler Wunschzeit. |
| **Wissensbasis** | Von Mitarbeitenden gepflegte Einträge (Öffnungszeiten, Leistungen, Preise …), aus denen die KI antwortet. |
| **Sperrzeit** | Kalendereintrag ohne Kunde (Urlaub, Schulung), blockiert Zeitfenster. |
| **Verlauf** | Protokoll „wer hat was wann“ an einer Terminanfrage bzw. einem Rückruf. |
| **Tool** | Funktion des Backends, die die Sprach-KI im Gespräch aufruft (z. B. `check_availability`). |

---

## 4. Use Cases

### 4.1 Use-Case-Diagramm

```mermaid
flowchart LR
    K(["👤 Anrufende/r"])
    M(["👤 Mitarbeiter/in"])
    A(["👤 Admin"])
    KI(["🤖 Sprach-KI<br/>(ElevenLabs)"])
    MAIL(["✉️ E-Mail-Dienst<br/>(Brevo)"])

    subgraph System["KI-Rufbot"]
        UC1(["UC-01 Auskunft erhalten"])
        UC2(["UC-02 Termin anfragen"])
        UC3(["UC-03 Rückruf erbitten"])
        UC4(["UC-04 Terminstatus prüfen,<br/>absagen oder ändern"])
        UC5(["UC-05 Terminanfrage bearbeiten"])
        UC6(["UC-06 Rückruf bearbeiten"])
        UC7(["UC-07 Kunden/Vorgang suchen"])
        UC8(["UC-08 Wissensbasis pflegen"])
        UC9(["UC-09 Kalender/Sperrzeiten pflegen"])
        UC10(["UC-10 Auswertung ansehen,<br/>exportieren, Tagesplan drucken"])
        UC11(["UC-11 Benutzer und<br/>Firmendaten verwalten"])
        UC12(["UC-12 Kunden benachrichtigen"])
    end

    K --- UC1 & UC2 & UC3 & UC4
    UC1 & UC2 & UC3 -.-> KI
    M --- UC5 & UC6 & UC7 & UC8 & UC9 & UC10
    A --- UC11
    A -. "erbt" .-> M
    UC5 -. "«include»" .-> UC12
    UC4 -. "«include»" .-> UC12
    UC12 -.-> MAIL
```

### 4.2 Beschreibungen der zentralen Use Cases

**UC-02 – Termin anfragen**

| Feld | Inhalt |
|---|---|
| Akteure | Anrufende/r (primär), Sprach-KI |
| Vorbedingung | Gespräch über die Webseite gestartet, KI-Hinweis wurde angezeigt |
| Auslöser | Anrufende/r äußert Terminwunsch |
| Hauptablauf | 1. KI fragt nach Leistung und Wunschzeitraum. 2. KI ruft freie Zeitfenster ab (`check_availability`) und nennt 2–3. 3. Anrufende/r wählt eins. 4. KI erfragt Name, Telefonnummer, optional E-Mail, und wiederholt sie. 5. KI legt die Anfrage an (`create_appointment_request`), das Zeitfenster wird reserviert. 6. KI nennt die Vorgangsnummer und sagt deutlich: „Das ist eine Anfrage, die Werkstatt bestätigt.“ |
| Alternativen | 3a. Kein passendes Fenster → Rückrufwunsch (UC-03). 4a. Nummer unvollständig → KI fragt erneut (AT-05). 5a. Fenster inzwischen belegt → KI nennt Alternativen (AT-08). |
| Nachbedingung | Terminanfrage „vorgeschlagen“ im Dashboard, Zeitfenster reserviert, Gespräch mit Zusammenfassung gespeichert |
| Anforderungen | US-03, US-04, NFR-01, NFR-02 |

**UC-05 – Terminanfrage bearbeiten**

| Feld | Inhalt |
|---|---|
| Akteure | Mitarbeiter/in, E-Mail-Dienst |
| Vorbedingung | Angemeldet; Terminanfrage vorhanden |
| Hauptablauf | 1. Mitarbeiter/in öffnet die Anfrage (Liste, Suche oder Live-Hinweis). 2. Wählt ein freies Zeitfenster bzw. übernimmt das reservierte. 3. Bestätigt; optional mit E-Mail an den Kunden (Vorschau). 4. System speichert Status, Kalendereintrag und Verlauf. |
| Alternativen | 3a. Ablehnen mit Notiz → Zeitfenster wird frei. 3b. Kunde hat Änderungswunsch → neues Fenster vorschlagen → wieder „vorgeschlagen“. |
| Nachbedingung | Status bestätigt/abgelehnt, Kunde ggf. per E-Mail informiert, Eintrag im Verlauf |
| Anforderungen | US-08, US-09, US-10, US-12 |

**UC-04 – Terminstatus prüfen, absagen oder ändern**

| Feld | Inhalt |
|---|---|
| Akteure | Anrufende/r |
| Hauptablauf | 1. Kunde öffnet die Statusseite (Link aus E-Mail oder Webseite). 2. Gibt Vorgangsnummer und Telefonnummer ein. 3. Sieht Status und Termin. 4. Kann absagen (mit Rückfrage, optional Grund) oder einen anderen Termin wünschen. |
| Alternativen | 2a. Nummer und Vorgang passen nicht → gleiche Meldung wie bei unbekanntem Vorgang (kein Datenleck). 2b. Zu viele Versuche → Sperre. |
| Nachbedingung | Absage: Status „vom Kunden abgesagt“, Zeitfenster frei, Bestätigungsmail. Änderungswunsch: im Dashboard sichtbar, Termin bleibt bis zur Neuplanung. |
| Anforderungen | US-06, US-07, NFR-03 |

---

## 5. User Stories

Priorität nach MoSCoW: **M** = Muss, **S** = Soll, **K** = Kann. „Tests“ verweist auf
[TESTING.md](../testing/TESTING.md). Status: alle Stories sind umgesetzt und getestet (Stand 10.12.2026).

### Epic E1 – Gespräch mit der KI (Kundensicht)

| ID | User Story | Akzeptanzkriterien | Rationale | SH | Herkunft | Prio | Tests |
|---|---|---|---|---|---|---|---|
| US-01 | Als **Anrufende/r** möchte ich Fragen zu Öffnungszeiten, Leistungen und Preisen sofort beantwortet bekommen, damit ich nicht warten oder zurückgerufen werden muss. | 1. Antwort stammt aus der Wissensbasis. 2. „Wann habt ihr samstags offen?“ → „Samstag 8:00 bis 12:00 Uhr“. 3. Deaktivierte Einträge werden nicht verwendet. | Häufigste Anrufgründe sind Standardfragen; sie binden Personal. | SH-3, SH-2 | Produktidee Team | M | AT-01, AT-02, UT-KB-*, CT-PUB-03 |
| US-02 | Als **Anrufende/r** möchte ich, dass die KI nichts erfindet, damit ich mich auf Auskünfte verlassen kann. | 1. Ohne Treffer meldet das Tool `found=false` mit der Anweisung, nichts zu erfinden. 2. KI bietet stattdessen einen Rückruf an. | Falsche Preise/Zusagen schaden Vertrauen und können rechtliche Folgen haben. | SH-3, SH-1 | Team (Risikoanalyse) | M | AT-06, UT-KB-07 |
| US-03 | Als **Anrufende/r** möchte ich per Sprache einen Werkstatttermin anfragen, damit ich auch außerhalb der Bürozeiten einen Termin bekomme. | 1. KI nennt nur freie Fenster innerhalb der Öffnungszeiten. 2. Anfrage wird mit Status „vorgeschlagen“ gespeichert, **nicht bestätigt** – Ausnahme: freigegebene Routineleistungen (US-26). 3. Zeitfenster ist reserviert (keine Doppelbuchung). 4. KI nennt die Vorgangsnummer. | Kernnutzen: Aufträge nicht verlieren. Bestätigung bleibt beim Menschen, da nur er die Werkstattlage kennt. | SH-3, SH-1 | Produktidee Team | M | AT-03, AT-08, CT-APPT-02/03, CT-TOOL-04/05 |
| US-04 | Als **Anrufende/r** möchte ich einen vorgeschlagenen oder direkt gebuchten Termin im selben Gespräch ändern können. | 1. Reservierung wird verschoben, altes Fenster wird frei. 2. Nur Termine aus dem eigenen Gespräch sind änderbar. 3. Ein direkt gebuchter Termin bleibt verbindlich. | Natürliche Gesprächsführung („doch lieber Dienstag“). | SH-3 | Team | S | AT-07, AT-14, CT-TOOL-06 |
| US-05 | Als **Anrufende/r** möchte ich um einen Rückruf bitten, wenn die KI nicht helfen kann. | 1. Name, gültige Telefonnummer und Grund sind Pflicht. 2. Unvollständige Nummer → Nachfrage, nichts gespeichert. 3. Rückruf erscheint als „offen“. | Komplexe Anliegen brauchen einen Menschen; kein Anliegen darf verloren gehen. | SH-3, SH-2 | Produktidee Team | M | AT-04, AT-05, CT-CB-02 |
| US-06 | Als **Kunde** möchte ich den Status meines Termins online prüfen, damit ich nicht anrufen muss. | 1. Vorgangsnummer + Telefonnummer zeigen Status und Termin. 2. Keine persönlichen Daten in der Antwort. 3. Falsche Kombination → gleiche Meldung wie unbekannt. 4. Durchprobieren wird begrenzt. | Entlastet das Telefon; Sicherheit gegen Ausspähen. | SH-3, SH-4 | Team | S | CT-STATUS-01..03, FE-CT-STATUS-01/02, E2E-03 |
| US-07 | Als **Kunde** möchte ich meinen Termin selbst absagen oder einen anderen wünschen. | 1. Absage nur nach Rückfrage; Zeitfenster wird frei; Bestätigungsmail. 2. Änderungswunsch wird vorgemerkt, bisheriger Termin bleibt. 3. Erledigte/abgelehnte Termine nicht änderbar. | Freie Fenster können neu vergeben werden; weniger No-Shows. | SH-3, SH-1 | Team | S | CT-SELF-01..08, E2E-03, E2E-04 |
| US-26 | Als **Anrufende/r** möchte ich einen Reifen- oder Ölwechsel sofort verbindlich buchen, damit ich nicht auf eine Bestätigung warten muss. | 1. Direkt gebucht wird nur, wenn die Leistung in den Einstellungen freigegeben ist (Standard: Reifenwechsel, Ölwechsel), das Zeitfenster frei ist und weder Leistung noch Notiz auf ein Problem hinweisen (z. B. Geräusch, Defekt, Unfall). 2. Sonst bleibt es eine Anfrage (US-03). 3. Der Termin steht als „bestätigt“ im Dashboard und im Kalender; mit E-Mail-Adresse geht eine Bestätigung raus. 4. Der Verlauf zeigt „direkt verbindlich gebucht“ durch den KI-Assistenten. 5. Admins wählen die freigegebenen Leistungen im Dashboard aus; leere Auswahl schaltet die Direktbuchung ab. | Routinearbeiten sind planbar; Kunden wollen sofort Sicherheit, Mitarbeitende sparen das Bestätigen. Die Werkstatt behält die Kontrolle über den Umfang. | SH-3, SH-2, SH-1 | Team-Entscheidung 10.12.2026 | S | AT-11..14, AT-16, UT-RTN-01..04, CT-SET-06 |
| US-27 | Als **Anrufende/r** möchte ich erfahren, welche Reifengröße für mein Modell üblich ist. | 1. Für 14 gängige Modelle stehen übliche Größen je Generation in der Wissensbasis, mit Quelle recherchiert. 2. Jede Antwort verweist auf Fahrzeugschein (Feld 15.1/15.2) bzw. Reifenflanke als verbindliche Angabe. 3. Für andere Modelle nennt die KI keine Größe, sondern erklärt, wo man sie abliest. 4. Fragen zum Reifenwechsel selbst finden weiterhin Preis und Ablauf. | Häufige Frage vor dem Reifenkauf oder -wechsel; spart Rückrufe. Falsche Größen wären teuer, deshalb nur „üblich“ mit Verweis auf die verbindliche Quelle. | SH-3 | Team-Entscheidung 10.12.2026 | K | AT-15, AT-15b |
| US-34 | Als **Anrufende/r** möchte ich beim Ölwechsel erfahren, wie viel Motoröl mein Modell ungefähr braucht. | 1. Für die 10 Marken mit den meisten Neuzulassungen in Europa (VW, Škoda, Toyota, Renault, BMW, Mercedes-Benz, Peugeot, Audi, Dacia, Kia) stehen für 43 gängige Modelle Ölmengen je Generation und Motor in der Wissensbasis, aus einer genannten Quelle abgelesen. 2. Jede Antwort nennt die Mengen als Richtwerte und verweist auf die Herstellerangabe; der Preis des Ölwechsels ist enthalten. 3. Hat die Quelle für eine Generation keinen Wert, sagt der Eintrag das offen, statt zu schätzen. 4. Bei „3er BMW“ erscheint nur der 3er, nicht zusätzlich 1er oder 5er; die reine Preisfrage findet weiter den Preis zuerst. | Kunden fragen beim Ölwechsel oft nach der Ölmenge (Wunsch des Teams); spart Rückrufe. Falsche Mengen wären peinlich, deshalb nur belegte Werte als Richtwert. | SH-3 | Team-Entscheidung 12.12.2026 | K | AT-17, AT-17b, UT-KB-22..24 |
| US-35 | Als **Anrufende/r** möchte ich Alltagsfragen rund ums Auto beantwortet bekommen: Warnleuchten, HU-Frist, Profil und Winterreifen, Garantie in der freien Werkstatt, Unfall mit Versicherung, Wartungsintervall meiner Marke. | 1. Je ein Eintrag zu Warnleuchten, HU-Frist, Profil/Reifenalter/Winterreifenpflicht, Herstellergarantie, Unfallschaden mit Versicherung und Inspektionsfälligkeit, belegt aus ADAC-Ratgeberseiten. 2. Wartungsintervalle für die 10 Marken aus US-34, als übliches Muster mit Verweis auf Serviceanzeige und Serviceheft. 3. Keine Ferndiagnose und keine Rechtsberatung: Der Bot sagt bei Warnleuchten, dass er das Weiterfahren nicht beurteilen kann, und verweist bei der Kaskoversicherung auf den eigenen Vertrag. 4. Ohne Markennennung erscheint kein beliebiger Marken-Eintrag, sondern die allgemeine Antwort. | Häufige Fragen am Werkstatttelefon (Vorschlag aus dem Team); gerade als freie Werkstatt ist die Garantiefrage ein Verkaufsargument. | SH-3 | Team-Entscheidung 12.12.2026 | K | AT-18..23, UT-KB-25 |
| US-36 | Als **Anrufende/r** möchte ich wissen, ob mein Auto einen Zahnriemen oder eine Steuerkette hat und wann der Wechsel fällig ist. | 1. Ein allgemeiner Eintrag erklärt den Unterschied, das Risiko eines gerissenen Zahnriemens und das Warnzeichen Rasseln. 2. Für die gängigen Modelle der 10 Marken aus US-34 stehen Antriebsart und Wechselintervall je Motor, nur wörtlich aus den Inspektionsseiten von repareo.de übernommen; widersprüchliche oder fehlende Angaben werden offen genannt. 3. Der Bot fragt bei motorabhängigen Fragen (Ölmenge, Zahnriemen, Wartung) nach Modell, Baujahr, Kraftstoff und Leistung (Fahrzeugschein Feld P.2), nennt Werte nur aus der Wissensbasis und erfindet keinen Preis. 4. Die Fahrgestellnummer oder die Schlüsselnummern (Feld 2.1/2.2) nimmt der Bot nur als Notiz zum Termin auf; er leitet daraus selbst nichts ab. | Frage aus dem Team; ein versäumter Zahnriemenwechsel führt meist zu einem Motorschaden. Eine Abfrage per Fahrgestellnummer bräuchte eine kostenpflichtige Datenbank, deshalb fragt der Bot nach Motordaten. | SH-3 | Team-Entscheidung 12.12.2026 | K | AT-24..26 |

### Epic E2 – Bearbeitung im Dashboard (Werkstattsicht)

| ID | User Story | Akzeptanzkriterien | Rationale | SH | Herkunft | Prio | Tests |
|---|---|---|---|---|---|---|---|
| US-08 | Als **Mitarbeiter/in** möchte ich alle Terminanfragen mit Status sehen und filtern. | 1. Liste neueste zuerst, Filter nach Status. 2. Aktualisiert sich alle 30 s ohne Neuladen. | Überblick über offene Arbeit. | SH-2 | Produktidee Team | M | CT-APPT-11, E2E-02 |
| US-09 | Als **Mitarbeiter/in** möchte ich ein Zeitfenster vorschlagen und Termine bestätigen, ablehnen oder als erledigt markieren. | 1. Übergänge nur laut Zustandsmodell (Abschnitt 8). 2. Kein „bestätigt“ ohne Zeitfenster. 3. Ablehnen/Absagen gibt das Fenster frei. 4. Doppelbuchung → Fehlermeldung. 5. Ein vorgeschlagenes Zeitfenster lässt sich durch ein anderes ersetzen (Gegenvorschlag an den Kunden, optional per E-Mail); der Knopf „Anderen Termin vorschlagen“ im Detailfenster führt direkt zur Terminauswahl (Rückmeldung Team 13.12.2026). | Verbindliche Zusage durch Menschen (Ausnahme: freigegebene Routineleistungen, US-26); Kalender bleibt konsistent. | SH-2, SH-1 | Produktidee Team | M | CT-APPT-05..08, UT-APPT-01/02, E2E-02 |
| US-10 | Als **Mitarbeiter/in** möchte ich den Kunden beim Bestätigen/Ablehnen per E-Mail informieren können. | 1. Vorschau vor dem Senden. 2. Versand nur mit Häkchen und E-Mail-Adresse. 3. Jeder Versuch wird protokolliert (gesendet/simuliert/fehlgeschlagen). 4. Mail enthält Link zur Statusseite. | Kunde weiß verbindlich Bescheid; Nachweis bei Rückfragen. | SH-2, SH-3 | Team | S | CT-NOTIF-01..08, FE-CT-NOTIF-01..04, MT-MAIL-01 |
| US-11 | Als **Kunde** möchte ich am Vortag an meinen Termin erinnert werden. | 1. Nur bestätigte Termine am Folgetag mit E-Mail. 2. Jede Erinnerung nur einmal. 3. Automatischer Lauf täglich, geschützt durch Geheimnis. | Weniger vergessene Termine. | SH-3, SH-1 | Team | K | REM-01..04 |
| US-12 | Als **Mitarbeiter/in** möchte ich Rückrufwünsche als in Bearbeitung/erledigt markieren. | 1. Status offen → in Bearbeitung → erledigt. 2. Telefonnummer ist anklickbar. 3. Zähler in der Seitenleiste. | Kein Rückruf geht verloren. | SH-2 | Produktidee Team | M | CT-CB-01, E2E-11 |
| US-13 | Als **Mitarbeiter/in** möchte ich Gespräche mit Zusammenfassung, Kategorie und nächsten Schritten sehen. | 1. Zusammenfassung wird von der KI am Ende gespeichert. 2. Gespräch mit offenen Anfragen bleibt „offen“. 3. Verwaiste Gespräche werden nach 15 min geschlossen. 4. Verlauf (Transkript) nur, wenn eingeschaltet. | Nachvollziehbarkeit ohne Mithören; Datensparsamkeit. | SH-2, SH-4 | Team; DEF-010/011 aus Gesprächstest | M | AT-09, AT-10, CT-VOICE-06 |
| US-14 | Als **Mitarbeiter/in** möchte ich Kunden über Name, Telefonnummer oder Vorgangsnummer finden und alle Kontakte eines Kunden sehen. | 1. Suche ab 2 Zeichen, Strg+K. 2. Nummer in jeder Schreibweise. 3. Kundenhistorie mit Zeitleiste; Klick öffnet den Vorgang. | Rückfragen von Stammkunden schnell beantworten. | SH-2 | Team-Entscheidung 09.12.2026 | S | SRCH-01..05, E2E-10 |
| US-15 | Als **Mitarbeiter/in** möchte ich sehen, wer was wann an einem Vorgang getan hat. | 1. Einträge von Mitarbeitenden (Name), KI-Assistent, Kunde, System. 2. Statuswechsel, Zeitfenster, E-Mails, Änderungen. 3. Wird mit dem Vorgang gelöscht. | Übergaben im Team, Nachvollziehbarkeit bei Rückfragen. | SH-2, SH-1 | Team-Entscheidung 09.12.2026 | S | ACT-01..05, E2E-11 |
| US-16 | Als **Mitarbeiter/in** möchte ich bei neuen Anfragen sofort einen Hinweis bekommen. | 1. Hinweis unten rechts mit „Öffnen“. 2. Optional Ton und Desktop-Benachrichtigung (pro Browser). 3. Kein Hinweis-Schwall beim Anmelden. | Schnelle Reaktion ohne ständiges Nachsehen. | SH-2 | Team-Entscheidung 09.12.2026 | K | E2E-11 |
| US-17 | Als **Mitarbeiter/in** möchte ich einen Tagesplan ausdrucken. | 1. Termine des Tages nach Uhrzeit, Sperrzeiten, offene Rückrufe. 2. Druckansicht ohne Menü. | Plan an der Werkstattwand / am Arbeitsplatz. | SH-2 | Team-Entscheidung 09.12.2026 | K | E2E-12 |
| US-18 | Als **Mitarbeiter/in** möchte ich Sperrzeiten im Kalender eintragen. | 1. Sperrzeit blockiert Zeitfenster für KI und Dashboard. 2. Termine lassen sich nicht als Sperrzeit löschen. | Urlaub/Schulungen sollen nicht gebucht werden. | SH-2 | Team | S | CT-CAL-01/02, UT-CAL-* |
| US-19 | Als **Mitarbeiter/in** möchte ich die Wissensbasis pflegen, damit KI und Webseite aktuelle Auskünfte geben. | 1. Anlegen, ändern, deaktivieren, löschen. 2. Änderungen wirken sofort auf KI und Webseite. 3. „Bot-Suche testen“. | Preise und Zeiten ändern sich; ohne Entwickler anpassbar. | SH-2, SH-1 | Produktidee Team | M | CT-KB-01/02, CT-PUB-02/03 |
| US-28 | Als **Mitarbeiter/in** möchte ich Gespräche, Terminanfragen und Rückrufwünsche nach einem Tag filtern, damit ich z. B. nur die heutigen Vorgänge sehe. | 1. Datumsfeld, „Heute“ und „Alle Tage“ in allen drei Listen. 2. Gespräche nach Gesprächsdatum, Rückrufwünsche nach Eingang, Terminanfragen nach Termintag. 3. Kombinierbar mit Status- und Kategoriefilter. 4. Leerer Tag → verständlicher Hinweis. | Bei vielen Vorgängen den Überblick über einen Arbeitstag behalten. | SH-2 | Team-Entscheidung 10.12.2026 | S | CT-DAY-01, E2E-14 |
| US-29 | Als **Mitarbeiter/in** möchte ich abgearbeitete Vorgänge einzeln oder gesammelt löschen, damit die Listen übersichtlich bleiben. | 1. „Löschen“ in jeder abgeschlossenen Zeile, „Erledigte löschen (n)“ für alle abgeschlossenen Einträge der aktuellen Liste (mit Tagesfilter) und bei Terminanfragen „Ausgewählte löschen (n)“ für per Haken markierte abgeschlossene Einträge. 2. Vorher Rückfrage „Wirklich löschen?“; Abbrechen löscht nichts. 3. Gesammelt löschbar sind nur abgeschlossene Vorgänge (Termine: erledigt, abgelehnt, abgesagt); sonst wird nichts gelöscht. 4. Verlauf wird mitgelöscht; bei Gesprächen bleiben Anfragen erhalten. | Abgeschlossenes soll nicht bis zur automatischen Löschfrist (90 Tage) stören; Datensparsamkeit. | SH-2, SH-4 | Team-Entscheidung 10.12.2026 | S | CT-DEL-01/02, E2E-14 |
| US-30 | Als **Mitarbeiter/in** möchte ich Termine und Rückrufe im Kalender und im Tagesplan als erledigt abhaken. | 1. Tagesplan: Abhakfeld bei bestätigten Terminen und offenen Rückrufen; nach dem Abhaken ✓ bzw. Rückruf aus der Liste. 2. Kalender: „✓ Erledigt“ bei bestätigten Terminen, erledigte Termine durchgestrichen. 3. Termine nur nach Rückfrage („erledigt“ ist endgültig). 4. Übergänge wie im Zustandsmodell (nur bestätigt → erledigt). | Abhaken direkt dort, wo die Werkstatt arbeitet, ohne die Terminliste zu öffnen. | SH-2 | Team-Entscheidung 10.12.2026 | S | CT-CAL-03, E2E-15 |
| US-31 | Als **Mitarbeiter/in** und als **Kunde/Kundin** möchte ich Dashboard und Firmen-Webseite in einem dunklen Modus nutzen, damit sie bei wenig Licht angenehmer zu lesen sind. | 1. Umschalter (Mond/Sonne) in der Kopfzeile der Webseite, in der Kopfzeile des Dashboards und auf der Login-Seite. 2. Ohne eigene Wahl gilt die Einstellung des Betriebssystems; die Wahl wird pro Browser gespeichert und gilt für Webseite und Dashboard. 3. Kein Aufblitzen des hellen Modus beim Laden. 4. Texte bleiben gut lesbar (Kontrast mind. 4,5 : 1). 5. Der Ausdruck (Tagesplan) bleibt hell. | Angenehmeres Lesen am Bildschirm, besonders abends; verbreiteter Wunsch an Webseiten und Arbeitsoberflächen. | SH-2, SH-3 | Team-Entscheidung 10.12.2026 | K | FE-CT-THEME-01..03 |
| US-32 | Als **Mitarbeiter/in** möchte ich alle Kunden mit fester Kundennummer in einer Übersicht sehen und filtern, damit ich schnell erkenne, wer Stammkunde ist und bei wem noch etwas offen ist. | 1. Jeder Kunde (eine Telefonnummer) bekommt beim ersten Kontakt automatisch eine Kundennummer „K-10001“ usw.; weitere Kontakte derselben Nummer – auch anders geschrieben – gehören zum selben Kunden. 2. Eine Nummer wird nie neu vergeben, auch nicht nach dem Löschen. 3. Seite „Kunden“ in der Seitenleiste: Kennzahlen (gesamt, mit offenen Vorgängen, Stammkunden ab 2 Kontakten, Neukunden der letzten 30 Tage), die zugleich filtern; Suche nach Nummer, Name, Telefon, E-Mail; Sortierung nach letztem Kontakt, Name, Nummer, Kontaktzahl. 4. Je Kunde: Kontakte nach Art, offene Vorgänge, nächster bestätigter Termin, letzter Kontakt, Kunde seit; Klick öffnet die Kundenhistorie. 5. Kundennummer auch in Terminen, Rückrufen, Gesprächen, Suche (Strg+K) und Kundenhistorie. 6. Werden alle Kontakte gelöscht (manuell oder Löschfrist), verschwindet auch der Kunde. | Telefonnummern sind am Telefon unhandlich; eine kurze Nummer erleichtert Rückfragen. Die Übersicht zeigt Stammkunden und offene Arbeit auf einen Blick. | SH-1, SH-2 | Team-Entscheidung 10.12.2026 | S | CT-CUST-01..05, FE-CT-CUST-01..02 |
| US-33 | Als **Inhaber/in** möchte ich nach jedem KI-Gespräch eine automatische Auswertung sehen, damit ich die Qualität des Assistenten beurteilen und die Wissensbasis gezielt ergänzen kann. | 1. Jedes KI-Gespräch wird nach fünf Punkten geprüft: Anliegen erkannt, passende Antwort gegeben, Termin korrekt aufgenommen, ohne Mitarbeiter erledigt, Wissensbasis ausreichend; Ergebnis je Punkt „Erfüllt“, „Hinweis“, „Problem“ oder „Entfällt“ mit Begründung. 2. Die Prüfung steht in der Gesprächsansicht; manuell erfasste Gespräche werden nicht bewertet. 3. Seite „KI-Qualität“ für 7/30/90 Tage: Anteil ohne Beanstandung, Anteil mit Übernahme durch Mitarbeitende, Ergebnis je Prüfpunkt, Fragen ohne Antwort in der Wissensbasis (gleiche Fragen zusammengezählt), Gespräche zur Prüfung mit Link. 4. Keine zusätzlichen Kosten: kein weiterer Aufruf eines Sprachmodells. 5. Das Protokoll enthält keine Kundendaten und wird mit dem Gespräch gelöscht. | Ohne Auswertung bleibt unklar, wie gut der Assistent arbeitet und welche Fragen in der Wissensbasis fehlen. | SH-1, SH-2 | Team-Entscheidung 10.12.2026 | S | CT-QA-01..04, FE-CT-QA-01..03 |
| US-37 | Als **Mitarbeiter/in** möchte ich Gespräche, Terminanfragen und Rückrufwünsche markieren (z. B. „Dringend“ oder „Wartet auf Teile“) und markierte Vorgänge gesammelt sehen, damit nichts Wichtiges in den Listen untergeht. | 1. Vier feste Markierungen: Dringend, Unfall/Versicherung, Wartet auf Teile, Rückfrage beim Kunden; höchstens eine je Vorgang, jederzeit änderbar oder entfernbar. 2. Setzen in der Liste (Rückrufe) bzw. in der Detailansicht (Termine, Gespräche); das Etikett erscheint in der Liste. 3. Jede Liste lässt sich nach Markierung filtern. 4. Die Seitenleiste zeigt je Markierung die Zahl offener Vorgänge (abgeschlossene zählen nicht) und führt zu einer Sammelseite mit Terminen, Rückrufen und Gesprächen; die Zahl ändert sich sofort nach einer Änderung. Abgeschlossene markierte Vorgänge stehen auf der Sammelseite gesondert unter „Abgeschlossen“; beim Markieren eines abgeschlossenen Vorgangs weist ein Hinweis darauf hin (Rückmeldung Team 13.12.2026). 5. Setzen und Entfernen stehen mit Namen im Verlauf. | Vorschlag aus dem Team; die automatischen Kategorien sagen, was der Kunde wollte, aber nicht, was die Werkstatt noch tun muss. Frei anlegbare Kategorien wurden bewusst verworfen (Aufwand und Fehlerrisiko kurz vor der Abgabe). | SH-2 | Team-Entscheidung 12.12.2026 | S | CT-MARK-01..04, FE-CT-MARK-01..03, FE-UT-LBL-04 |
| US-38 | Als **Mitarbeiter/in** möchte ich, dass ein Gespräch von selbst als erledigt gilt, sobald alle daraus entstandenen Terminanfragen und Rückrufwünsche abgeschlossen sind, damit ich es nicht zusätzlich von Hand abhaken muss. | 1. Abgeschlossen sind: Termin bestätigt (ohne offenen Änderungswunsch), erledigt, abgelehnt oder vom Kunden abgesagt; Rückruf erledigt. 2. Sind alle Anfragen eines offenen Gesprächs abgeschlossen, wird es „erledigt“. 3. Wird eine Anfrage wieder offen (z. B. Änderungswunsch des Kunden), wird das Gespräch wieder „offen“. 4. Laufende Gespräche, Gespräche ohne Anfragen sowie reine Notiz- oder Markierungsänderungen bleiben unberührt. | Team-Test 12.12.2026: Ein Anruf mit einem direkt gebuchten und einem angefragten Termin blieb nach der Bestätigung offen. | SH-2 | Team-Entscheidung 13.12.2026 | S | AT-27, AT-28, CT-CSYNC-01..04 |
| US-39 | Als **Inhaber/in** möchte ich in den Einstellungen eigene Leistungen für die Direktbuchung ergänzen, damit die KI auch weitere planbare Arbeiten unserer Werkstatt sofort verbindlich buchen kann. | 1. Unter „Direktbuchung durch die KI“ lassen sich eigene Leistungen mit Namen und optionalen Suchwörtern hinzufügen; sie erscheinen in derselben Liste zum An- und Abhaken und lassen sich wieder entfernen. 2. Die KI erkennt eine eigene Leistung nur, wenn alle Wörter ihres Namens oder eines ihrer Suchwörter genannt werden (ein allgemeines Wort wie „wechseln“ reicht nicht). 3. Namen oder Suchwörter, die nach Reparatur oder Problem klingen (z. B. Bremse, Unfall), und doppelte Namen werden mit verständlicher Meldung abgelehnt. 4. Weiterhin gilt: nur angehakte Leistungen, freies Zeitfenster, kein Problem-Hinweis im Gespräch. 5. Nur Administratoren können die Liste ändern. | Die feste Liste aus US-26 deckt nicht alle Routinearbeiten einer Werkstatt ab. | SH-1, SH-2 | Rückmeldung Team 13.12.2026 | S | AT-29, CT-SET-07, UT-RTN-05/06, FE-CT-DB-01..03 |
| US-40 | Als **Mitarbeiter/in** möchte ich Fragen, die der Bot nicht beantworten konnte, mit wenigen Klicks in die Wissensbasis übernehmen, und der Bot soll gängige Synonyme verstehen, damit er beim nächsten Anruf eine Antwort hat. | 1. Auf der Seite „KI-Qualität“ hat jede Wissenslücke die Aktionen „Eintrag anlegen“ (neuer Eintrag, Titel und Suchwort mit der Frage vorausgefüllt) und „Als Suchwort ergänzen“ (Frage an einen bestehenden Eintrag hängen). 2. Findet die Suche eine Frage inzwischen, steht dort „Wird jetzt beantwortet“ statt der Aktionen. 3. Eine feste Synonymliste (z. B. TÜV = HU = Hauptuntersuchung, Bremsklötze = Bremsbeläge, Leihauto = Ersatzwagen) gilt für alle Einträge, ohne dass jedes Synonym als Schlüsselwort gepflegt werden muss. 4. Synonyme zählen weniger als das wörtlich genannte Wort; allgemeine Wörter wie „Preis“ stehen bewusst nicht in der Liste. 5. Alle bisherigen Suchtests bleiben unverändert grün. | Die Wissensbasis wird nur besser, wenn fehlende Antworten einfach nachgetragen werden können; Synonyme mussten bisher in jedem Eintrag einzeln stehen (ADR-12). | SH-1, SH-2 | Team-Entscheidung 13.12.2026 | S | CT-QA-05, UT-KB-26..28, FE-CT-QA-04/05, FE-CT-KB-01 |
| US-41 | Als **Inhaber/in (Admin)** möchte ich, dass ein erledigter Rückruf nicht versehentlich wieder geöffnet wird, und auf einer Seite sehen, wer was wann bestätigt, erledigt oder zugeordnet hat. | 1. Einen erledigten Rückrufwunsch können Mitarbeitende nicht zurück auf „offen“ oder „in Bearbeitung“ setzen (HTTP 403; im Dashboard statt der Auswahl der Hinweis „Wieder öffnen nur durch Administrator“). Notiz und Markierung bleiben änderbar. 2. Ein Admin kann ihn wieder öffnen; im Verlauf steht „Wieder geöffnet: …“ mit Namen. 3. Terminanfragen bleiben wie bisher: „erledigt“, „abgelehnt“ und „storniert“ sind endgültig. 4. Seite „Aktivitäten“ nur für Admins (Menüpunkt nur für Admins, API 403 für Mitarbeitende): alle Verlaufseinträge der letzten 7/30/90 Tage, neueste zuerst, mit Person, Aktion und verlinktem Vorgang; Filter nach Person und Art. 5. Keine Zählung oder Rangliste je Person; Einträge unterliegen der Löschfrist. | Ein versehentliches Zurücksetzen ließ erledigte Rückrufe wieder als Arbeit erscheinen; den Verlauf gab es nur einzeln je Vorgang (ADR-18). | SH-1 | Team-Entscheidung 13.12.2026 | S | ACT-06..08, CT-CSYNC-01, FE-CT-ACT-01..04 |
| US-42 | Als **Anrufer/in** möchte ich, dass der Bot Fachbegriffe auch dann versteht, wenn die Spracherkennung ein Wort leicht falsch hört, damit ich trotzdem eine Antwort bekomme. | 1. Die Spracherkennung bekommt eine Liste von Fachbegriffen (Zahnriemen, Hauptuntersuchung, NordWerk …), die sie bevorzugt erkennt. 2. Weicht ein Wort ab 7 Buchstaben mit gleichem Anfangsbuchstaben um genau einen Buchstaben ab („Inspecktion“, „Ersatzwagn“), findet die Wissenssuche den Eintrag trotzdem. 3. Ein solcher Treffer zählt weniger als das richtige Wort. 4. Kürzere Wörter und Wörter mit anderem Anfang zählen nicht, um Verwechslungen zu vermeiden. 5. Alle bisherigen Suchtests bleiben grün. | Bekannte Grenze aus ADR-12; im Team-Test kamen Hörfehler bei Fachwörtern vor. | SH-1, SH-3 | Team-Entscheidung 13.12.2026 | S | UT-KB-29..31, UT-AGENT-02 |
| US-43 | Als **Mitarbeiter/in** möchte ich, dass der Bot dringende Anrufe (Panne, Unfall) selbst markiert, damit ich sie sofort in der Seitenleiste sehe. | 1. Der Bot setzt nur „Dringend“ oder „Unfall/Versicherung“, an der neuen Terminanfrage bzw. dem Rückrufwunsch und am Gespräch. 2. Zusätzlich zur Angabe der KI prüft das Backend den Text auf feste Wortmuster (z. B. „springt nicht an“, „Unfall“, „rote Warnleuchte“); Unfall/Versicherung geht vor. 3. Eine vorhandene Markierung von Mitarbeitenden wird nicht überschrieben. 4. Der Verlauf zeigt „Markierung gesetzt“ mit „KI-Assistent“. 5. Alltägliche Anliegen und ähnlich aussehende Wörter („unfallfrei“, „Verbrauch“, „Zeitspanne“) lösen nichts aus. | Dringende Fälle sollen nicht in der Liste untergehen; die Markierungen (US-37) setzten bisher nur Mitarbeitende (ADR-19). | SH-1, SH-2 | Team-Entscheidung 13.12.2026 | S | UT-URG-01..03, CT-TOOL-URG-01..03, UT-AGENT-01 |
| US-44 | Als **Mitarbeiter/in** möchte ich, dass ein Termin im Kalender so lange belegt ist, wie die Leistung dauert, damit sich lange Arbeiten nicht mit dem nächsten Termin überschneiden. | 1. Bekannte Leistungen haben eine feste Dauer, passend zur Wissensbasis: Ölwechsel und Batterie 30 Min., Reifenwechsel 45 Min., HU, Klimaservice und Achsvermessung 60 Min., Bremsen 120 Min., Inspektion 180 Min., Zahnriemen 240 Min. 2. Mehrere Leistungen werden addiert, höchstens 8 Stunden. 3. Unbekannte Leistungen und Reparaturen bekommen die Standarddauer aus den Einstellungen. 4. Bot (`check_availability`) und Dashboard (Zeitfenster vorschlagen) zeigen nur Fenster, in die die ganze Leistung passt; Anfangszeiten im Stunden- bzw. Halbstundenraster. | Beim Test fiel auf, dass jeder Termin eine Stunde belegte, auch eine Inspektion von 2 bis 4 Stunden. | SH-1, SH-2 | Team-Test 15.12.2026 | S | UT-DUR-01..03, CT-TOOL-DUR-01/02 |

### Epic E3 – Verwaltung und Auswertung

| ID | User Story | Akzeptanzkriterien | Rationale | SH | Herkunft | Prio | Tests |
|---|---|---|---|---|---|---|---|
| US-20 | Als **Admin** möchte ich Konten für Mitarbeitende und Admins anlegen, Rollen ändern und Passwörter zurücksetzen. | 1. Nur Admins. 2. Doppelte E-Mail und Passwörter < 10 Zeichen abgelehnt. 3. Der letzte aktive Admin kann nicht entfernt/entmachtet werden. | Jede Person mit eigenem Konto (Nachvollziehbarkeit, Sicherheit). | SH-1 | Rückmeldung Team 09.12.2026 (DEF-016) | M | USR-01..06, E2E-06 |
| US-21 | Als **Benutzer/in** möchte ich mein Passwort selbst ändern. | Aktuelles Passwort nötig; neues ≠ altes; ≥ 10 Zeichen. | Sicherheit ohne Admin-Aufwand. | SH-2 | Team-Entscheidung 09.12.2026 | S | USR-07, E2E-07 |
| US-22 | Als **Admin** möchte ich Firmendaten und Öffnungszeiten pflegen. | 1. Nur Admins. 2. Ungültige Zeiten abgelehnt. 3. Wirkt auf Webseite, KI und Kalender. | Ein Datenstand für alle Kanäle. | SH-1 | Produktidee Team | M | CT-SET-01..03 |
| US-23 | Als **Inhaber/in** möchte ich eine Statistik über Anrufe, Stoßzeiten, Anliegen und Terminquote sehen. | 1. Zeitraum 7/30/90 Tage. 2. Vergleich zum Vorzeitraum. 3. Tabellenansicht zu jedem Diagramm. | Personalplanung, Nutzen des Assistenten belegen. | SH-1 | Team-Entscheidung 09.12.2026 | K | AN-01..06, E2E-05 |
| US-24 | Als **Mitarbeiter/in** möchte ich Listen als CSV für Excel exportieren. | 1. Deutsche Spalten, Umlaute korrekt, Semikolon. 2. Formel-Einschleusung entschärft. 3. Keine Gesprächsverläufe. | Weiterverarbeitung, Ablage. | SH-2, SH-4 | Team-Entscheidung 09.12.2026 | K | EXP-01..04, E2E-08 |
| US-25 | Als **Besucher/in der Webseite** möchte ich Leistungen, Preise, FAQ und Kontakt sehen und von dort mit der KI sprechen. | 1. Inhalte aus Wissensbasis und Firmendaten. 2. Anruf-Button auf jeder Seite. 3. Ohne KI-Zugang kundengerechter Hinweis. | Einstiegspunkt für Kunden; Webseite und KI sagen dasselbe. | SH-3 | Team | S | FE-CT-WEB-01..11, E2E-01 |

---

## 6. Nichtfunktionale Anforderungen

| ID | Kategorie | Anforderung (messbar) | Rationale | Herkunft | Tests / Nachweis |
|---|---|---|---|---|---|
| NFR-01 | Transparenz | Vor jedem Gespräch wird angezeigt, dass eine KI antwortet; die KI stellt sich als KI-Assistent vor. | Ehrlichkeit gegenüber Anrufenden; EU-KI-Verordnung Art. 50 (Transparenzpflicht) | SH-4, Team | E2E-01, Systemprompt „Transparenz“ |
| NFR-02 | Verlässlichkeit | Die KI bestätigt einen Termin nur bei einer von der Werkstatt freigegebenen Routineleistung mit freiem Zeitfenster und ohne Hinweis auf ein Problem (US-26), sonst nie. Sie nennt keine Information außerhalb der Wissensbasis. | Haftung, Vertrauen | Team | AT-03, AT-06, AT-12, AT-13, UT-RTN-03/04, CT-APPT-02 |
| NFR-03 | Datenschutz | Datensparsamkeit: Gesprächsverläufe standardmäßig nicht gespeichert; Löschung abgeschlossener Vorgänge nach 90 Tagen; Statusseite zeigt keine persönlichen Daten. | DSGVO Art. 5 (Datenminimierung, Speicherbegrenzung) | SH-4 | CT-VOICE-06, RET-01..03, CT-STATUS-01 |
| NFR-04 | Sicherheit | Alle internen Endpunkte nur mit Anmeldung; Passwörter gehasht; Login-Bremse (10 Versuche/10 min); API-Schlüssel nie im Browser; Sicherheits-Header. | Schutz von Kundendaten und Kosten | SH-1, SH-4 | CT-AUTH-*, SEC-01/02, CT-SET-04, CT-VOICE-04 |
| NFR-05 | Missbrauchsschutz | Höchstens 10 Gesprächsstarts pro Stunde und IP; Statusseite gegen Durchprobieren begrenzt. | Gesprächsguthaben der Sprach-KI kostet Geld | SH-1, SH-6 | CT-VOICE-05, CT-STATUS-03 |
| NFR-06 | Bedienbarkeit | Dashboard auf dem Handy ohne seitliches Scrollen; Tastaturbedienung; deutsche, verständliche Meldungen. | Nutzung in der Werkstatt, auch mobil | SH-2 | E2E-09, FE-UT-API-01..03 |
| NFR-07 | Verfügbarkeit / Kosten | Online-Betrieb ohne laufende Kosten (Free-Tarife von Vercel, Neon, Brevo); ohne Zugangsdaten läuft alles im Demo-Modus. | Studentisches Projekt ohne Budget | SH-6 | DEPLOYMENT.md, CT-VOICE-03 |
| NFR-08 | Wartbarkeit | Schichtenarchitektur, Docstrings, erzwungene Coding-Standards, automatische Tests bei jedem Push. | Weiterentwicklung durch mehrere Personen | SH-5, SH-6 | CODING_GUIDELINES.md, CI |
| NFR-09 | Austauschbarkeit | Sprach-KI und E-Mail-Dienst hinter Schnittstellen; Wechsel per Konfiguration. | Kein Anbieter-Lock-in, Tests ohne echte Dienste | SH-6 | UT-VOICE-01, CT-NOTIF-07 |
| NFR-10 | Antwortzeit | Jeder Tool-Aufruf der KI wird vom Backend in unter 1 s beantwortet; Listen laden ohne spürbare Verzögerung. | Gesprächspausen wirken unnatürlich | SH-3 | PERF-01 (alle 6 Tools in einem Gespräch, gemessen höchstens 29 ms je Aufruf) |

---

## 7. Gesprächsszenarien

Die Szenarien beschreiben typische Anrufe und sind 1:1 als Akzeptanztests umgesetzt
(`backend/tests/acceptance/test_call_scenarios.py`, `test_direct_booking.py`, `test_tire_sizes.py`). Der Systemprompt der KI steht in
[`voice-agent/prompts/rufbot_system_prompt.md`](../../voice-agent/prompts/rufbot_system_prompt.md).

| ID | Szenario | Erwartetes Verhalten | Test |
|---|---|---|---|
| GS-01 | „Wann habt ihr samstags offen?“ | Korrekte Zeit aus der Wissensbasis | AT-01 |
| GS-02 | „Was kostet der Klimaservice?“ | Preis „ab 99 Euro“ | AT-02 |
| GS-03 | Inspektion nächste Woche gewünscht | Freie Zeiten nennen, Anfrage „vorgeschlagen“, Vorgangsnummer | AT-03 |
| GS-04 | „Bitte rufen Sie mich wegen der Rechnung zurück“ | Rückruf mit Name, Nummer, Grund | AT-04 |
| GS-05 | Telefonnummer unvollständig diktiert | Nachfragen, erst dann speichern | AT-05 |
| GS-06 | Frage, die die Wissensbasis nicht kennt | Nichts erfinden, Rückruf anbieten | AT-06 |
| GS-07 | Termin im Gespräch umentscheiden | Reservierung verschieben | AT-07 |
| GS-08 | Gewünschtes Fenster schon belegt | Alternativen anbieten | AT-08 |
| GS-09 | Reifenwechsel am Donnerstag gewünscht, Fenster frei | Termin sofort verbindlich, Vorgangsnummer, ggf. Bestätigungsmail | AT-11 |
| GS-10 | Reifenwechsel, „ein Reifen verliert Luft“ | Nur Anfrage – ein Mitarbeiter entscheidet | AT-12 |
| GS-11 | „Ich habe einen Golf, welche Reifengröße brauche ich?“ | Übliche Größen nennen, auf Fahrzeugschein verweisen | AT-15 |

---

## 8. Zustandsmodell Terminanfrage

```mermaid
stateDiagram-v2
    [*] --> offen: Anfrage ohne Zeitfenster
    [*] --> vorgeschlagen: Anfrage mit Zeitfenster (KI oder Dashboard)
    offen --> vorgeschlagen: Mitarbeiter schlägt Zeitfenster vor
    vorgeschlagen --> offen: Zeitfenster entfernt
    vorgeschlagen --> bestaetigt: Mitarbeiter bestätigt / KI bei freigegebener Routineleistung
    offen --> abgelehnt
    vorgeschlagen --> abgelehnt
    bestaetigt --> abgelehnt
    offen --> storniert: Kunde sagt ab
    vorgeschlagen --> storniert: Kunde sagt ab
    bestaetigt --> storniert: Kunde sagt ab
    bestaetigt --> erledigt: Termin wahrgenommen
    abgelehnt --> [*]
    storniert --> [*]
    erledigt --> [*]
```

Regel: Bei **abgelehnt**, **storniert** und Rückkehr zu **offen** wird das Zeitfenster freigegeben.
Den Übergang nach **bestaetigt** löst ein Mitarbeiter aus. Einzige Ausnahme ist die Direktbuchung (US-26): Die KI
bestätigt direkt nach dem Reservieren, wenn die Leistung freigegeben ist und nichts auf ein Problem hindeutet.
Festgelegt in `backend/app/services/appointment_service.py` (`ALLOWED_TRANSITIONS`), identisch im
Frontend geprüft (FE-UT-LBL-01).

---

## 9. Erhebung und Validierung

| Methode | Was | Nachweis |
|---|---|---|
| Produktidee und Zielgruppe (P1) | Problem verpasster Anrufe in Werkstätten | Präsentation P1 |
| Interviews mit Mitarbeitenden aus der Praxis | Problem und Nutzen der Idee | [FEEDBACK_LOG.md](../feedback/FEEDBACK_LOG.md), FB-04 |
| Prototyp und Gesprächstests | Erstes echtes Sprachgespräch → DEF-010, DEF-011, präzisierter Prompt | MANUAL_TEST_LOG.md (MT-VOICE-01) |
| Nutzung der Online-Version durch das Team | DEF-012, DEF-013, DEF-016 → Änderungen | DEFECT_LOG.md |
| Vorführung und Tests mit Kommilitonen und weiteren Personen | Bedienbarkeit, Akzeptanz | FEEDBACK_LOG.md, FB-05, FB-06; Leitfaden für strukturierte Tests: [USER_TESTS.md](../testing/USER_TESTS.md) |
| Validierung der Anforderungen | Jede Muss-Anforderung hat einen automatisierten Akzeptanz- oder Komponententest | Traceability-Matrix |
| Review | Checkliste A in [REVIEW_GUIDELINES.md](../testing/REVIEW_GUIDELINES.md) | Prüfung der Anforderungen gegen Checkliste A beim Schreiben der Abgabedokumente |

## 10. Rückverfolgbarkeit

Anforderung → Komponente/Datei → Test: siehe [REQUIREMENTS_TRACEABILITY.md](REQUIREMENTS_TRACEABILITY.md).
