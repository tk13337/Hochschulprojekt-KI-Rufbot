# Protokoll manueller Tests

Manuelle Tests ergänzen die automatisierten Tests dort, wo echte Hardware, echte Sprache oder
externe Dienste beteiligt sind. Jeder Eintrag nennt die Belege (Datenbank, Server-Log), damit das
Ergebnis nachvollziehbar und nicht nur „gefühlt“ ist.

Statuswerte: **Bestanden** · **Bestanden mit Mängeln** · **Fehlgeschlagen** · **Noch nicht getestet**

---

## MT-VOICE-01 – Erstes echtes Sprachgespräch über die Web-Sprachdemo

| Feld | Inhalt |
|---|---|
| Datum | 02.12.2026, ca. 18:18 Uhr |
| Testperson | Teammitglied (Tom) |
| Umgebung | Lokal: Backend `localhost:8000`, Frontend `localhost:3000`, ElevenLabs-Agent `nordwerk_rufbot` (Standard-LLM des Anbieters) |
| Voraussetzungen | ElevenLabs-API-Key und Agent-ID in `.env`, Mikrofon freigegeben |
| Eingabe (gesprochen) | Frage nach einer Leistung, Terminwunsch Inspektion, Frage „Lackieren Sie Wohnmobildächer?“ |
| Erwartetes Ergebnis | Antworten nur aus der Wissensbasis; Terminanfrage im Status „vorgeschlagen“ (nicht bestätigt); unbekannte Frage wird offen als unbekannt behandelt und ein Rückruf angeboten; Gespräch dokumentiert |
| Rückmeldung Testperson | „Hat funktioniert“ |

**Belege aus Server-Log (Tool-Aufrufe in dieser Reihenfolge, alle HTTP 200):**
`search_knowledge` → `check_availability` → `create_appointment_request` → `save_conversation_summary` →
`search_knowledge` → `create_callback_request` → `save_conversation_summary`

**Belege aus der Datenbank (Gespräch #5):**

| Prüfpunkt | Erwartet | Tatsächlich | Ergebnis |
|---|---|---|---|
| Terminanfrage gespeichert | ja, „vorgeschlagen“ | Inspektion, Mo 07.12.2026 09:30, Status `vorgeschlagen` | ✔ |
| Termin nicht automatisch bestätigt | ja | nicht bestätigt | ✔ |
| Unbekannte Frage nicht erfunden | Rückruf statt Antwort | Rückruf „Frage, ob Wohnmobildächer lackiert werden“, Wunschzeit „Morgen ab 16:00 Uhr“; Zusammenfassung: „Da dazu keine Information vorliegt …“ | ✔ |
| Name/Telefon erfasst | ja | vorhanden (normalisiert) | ✔ |
| Zusammenfassung vorhanden | ja | vorhanden, sachlich | ✔ |
| Zusammenfassung vollständig | Termin **und** Rückruf | nur Rückruf erwähnt | ✘ → Prompt präzisiert |
| Gesprächsstatus | „offen“ (Mitarbeiter muss handeln) | „erledigt“ | ✘ → **DEF-011** |
| Gesprächsende erfasst | Endzeit gesetzt | keine Endzeit (`session/end` nicht im Log) | ✘ → **DEF-010** |

**Gesamtergebnis:** Bestanden mit Mängeln. Kernfunktionen (Sprache, Wissensbasis, Terminanfrage,
Rückruf, Dokumentation) funktionieren im echten Gespräch. Drei Mängel wurden gefunden und behoben
(siehe DEFECT_LOG.md); der erneute Sprachtest ist als **MT-VOICE-02** offen.

---

## MT-VOICE-02 – Nachtest nach Behebung von DEF-010 / DEF-011

| Feld | Inhalt |
|---|---|
| Status | **Noch nicht getestet** (erfordert erneutes echtes Gespräch) |
| Erwartet | Gespräch mit Terminanfrage oder Rückruf bleibt „offen“; Endzeit gesetzt; Zusammenfassung nennt alle Anfragen |

---

## MT-VOICE-03 – Gespräch beenden in der Online-Version (Nachtest DEF-012)

| Feld | Inhalt |
|---|---|
| Umgebung | Online: https://ki-rufbot.vercel.app |
| Durchführung | Gespräch starten, kurz sprechen, „Gespräch beenden“ klicken |
| Erwartet | Keine Fehlerseite; Verlauf zeigt „Gespräch beendet“; Start-Button wieder verfügbar; Gespräch im Dashboard mit Endzeit |
| Status | **Noch nicht getestet** (erfordert echtes Gespräch mit Mikrofon) |

---

## MT-VOICE-04 – Bot beendet das Gespräch nach der Verabschiedung selbst (`end_call`)

| Feld | Inhalt |
|---|---|
| Datum | 08.12.2026 |
| Anlass | Wunsch des Teams: Gespräch soll ohne Klick auf „Gespräch beenden“ enden, wenn man sich verabschiedet |
| Änderung | ElevenLabs-System-Tool `end_call` aktiviert (`voice-agent/build_agent_config.py`, übertragen mit `sync_prompt.py`); Prompt-Abschnitt „Gespräch beenden“ mit fester Reihenfolge: Zusammenfassung speichern → verabschieden → `end_call` |
| Durchführung | Textbasiertes Testgespräch über die offizielle WebSocket-Schnittstelle mit dem echten Agenten (Tool-Antworten simuliert) |
| Eingabe | 1. „Wann haben Sie am Samstag geöffnet?“ 2. „Danke, das war alles. Tschüss!“ |
| Erwartet | Antwort aus der Wissensbasis; danach `save_conversation_summary` → Verabschiedung → `end_call` → Verbindung schließt regulär |
| Tatsächlich | 1,9 s `search_knowledge` → „Am Samstag haben wir von acht bis zwölf Uhr geöffnet.“ · 3,7 s `save_conversation_summary` (Kategorie `allgemeine_frage`) · 4,5 s „Vielen Dank für Ihren Anruf, auf Wiederhören!“ · 7,5 s `end_call` · 7,7 s Verbindung geschlossen (Code 1000) |
| Status | **Bestanden** (Textkanal). Ergänzend automatisiert: FE-CT-10 (Auflegen durch den Bot wird im Browser als normales Ende behandelt). |
| Offen | Sprachtest im Browser durch das Team: wird die Verabschiedung vollständig gesprochen, bevor aufgelegt wird? |

---

## MT-MAIL-01 – Echte Terminbestätigung per E-Mail (Brevo)

| Feld | Inhalt |
|---|---|
| Datum | 08.12.2026 |
| Voraussetzungen | Brevo-Konto (Free, 300 E-Mails/Tag), bestätigter Absender, API-Key (`xkeysib-…`), IP-Sperre für den API-Key vom Team deaktiviert |
| Eingabe | Terminbestätigung „Inspektion, 15.12.2026, 09:30 Uhr“, Vorgangsnummer NW-TEST1, Empfänger = eigene Absenderadresse des Teams |
| Erwartet | Brevo nimmt die Nachricht an (HTTP 201, `messageId`), Zustellung ins Postfach |
| Tatsächlich | Angenommen mit `messageId`; Brevo-Statistik: 1 zugestellt (delivered) |
| Status | **Bestanden** (Versand und Zustellung laut Brevo). Sichtprüfung im Postfach: durch das Team |
| Befunde auf dem Weg | Falscher Schlüsseltyp (SMTP-Key `xsmtpsib-` statt API-Key `xkeysib-`); Brevo-IP-Sperre blockierte API-Zugriffe von unbekannten IPs – für Vercel (wechselnde IPs) deaktiviert |
