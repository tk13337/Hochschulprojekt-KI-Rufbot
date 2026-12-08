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
