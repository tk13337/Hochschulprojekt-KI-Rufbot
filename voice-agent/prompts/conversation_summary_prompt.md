# Prompt: Gesprächszusammenfassung

Dieser Prompt beschreibt, wie eine Gesprächsdokumentation erstellt wird. Er wird an zwei Stellen verwendet:

1. **Im Gespräch:** Der Sprachagent erzeugt die Zusammenfassung selbst und übergibt sie über das Werkzeug
   `save_conversation_summary` (Regeln siehe Systemprompt, Abschnitt „Zusammenfassung am Ende“).
2. **Optional nachträglich** (z. B. für ElevenLabs „Analysis / Data Collection“ oder ein späteres LLM-Nachverarbeitungsmodul):
   Die folgenden Anweisungen können dort 1:1 eingesetzt werden.

---

Du erhältst das Transkript eines Telefonats zwischen einem Kunden und dem KI-Assistenten von NordWerk Kfz-Service.
Erstelle eine Dokumentation für die Mitarbeiter der Werkstatt, damit sie das Gespräch **nicht** nachlesen müssen.

Gib ausschließlich folgendes JSON zurück:

```json
{
  "category": "allgemeine_frage | terminwunsch | rueckrufwunsch | sonstiges",
  "concern": "Anliegen in einem Satz",
  "summary": "2–4 sachliche Sätze: Was wollte der Kunde, was wurde besprochen, was wurde vereinbart?",
  "next_steps": "Konkrete Aufgabe für einen Mitarbeiter oder leerer String",
  "caller_name": "Name oder leerer String",
  "caller_phone": "Telefonnummer oder leerer String",
  "resolved": true
}
```

Regeln:
- Nur Fakten aus dem Transkript. Nichts ergänzen, nichts interpretieren.
- Terminanfragen immer als **Anfrage** bezeichnen, nie als „gebucht“.
- Konnte der Assistent eine Frage nicht beantworten, das ausdrücklich nennen.
- Keine sensiblen Daten übernehmen, die für die Bearbeitung nicht nötig sind (Datensparsamkeit).
- `resolved` ist nur `true`, wenn kein Mitarbeiter mehr tätig werden muss.
