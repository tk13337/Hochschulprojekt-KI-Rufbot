# Architektur und Entwurf

**Projekt:** KI-Rufbot · **Stand:** 10.12.2026
**Autorinnen/Autoren:** _(Team trägt Namen und Anteile in % ein)_
**Bezug:** PR-07 bis PR-10 (Aufgabenstellung), Bewertungskategorie „Architektur & Entwurf“
**Entscheidungen mit Begründung:** [DECISIONS.md](DECISIONS.md) (ADR-01 … ADR-17)

Alle Diagramme sind aus dem tatsächlichen Code abgeleitet (Stand Commit `4f8b0db`) und in Mermaid
geschrieben, damit sie zusammen mit dem Code versioniert werden und auf GitHub direkt sichtbar sind.

**Inhalt**
1. Systemkontext · 2. Verteilung (Deployment) · 3. Komponenten und Schichten ·
4. Verhalten: Sequenzdiagramme · 5. Datenmodell · 6. Klassenentwurf zentraler Teile ·
7. Zustände und Abläufe · 8. Entwurfsprinzipien · 9. Querschnittsthemen (Sicherheit, Datenschutz, Fehler)

---

## 1. Systemkontext

```mermaid
flowchart TB
    Kunde(["👤 Anrufende/r<br/>Browser, Mikrofon"])
    MA(["👤 Mitarbeitende / Admin<br/>Browser"])

    subgraph Rufbot["KI-Rufbot (unser System)"]
        FE["Frontend<br/>Webseite · Statusseite · Dashboard"]
        BE["Backend<br/>REST-API + Fachlogik"]
        DB[("Datenbank")]
    end

    EL["ElevenLabs<br/>Conversational AI<br/>(Sprache ⇄ Text, Sprachmodell)"]
    BR["Brevo<br/>E-Mail-Versand"]
    CRON["Vercel Cron<br/>täglich 15:00 UTC"]

    Kunde -- "HTTPS" --> FE
    MA -- "HTTPS" --> FE
    FE -- "REST/JSON" --> BE
    BE --> DB
    Kunde <-. "WebRTC/WebSocket:<br/>Audio" .-> EL
    FE -. "Tool-Aufrufe des Agenten<br/>weitergeleitet" .-> BE
    BE -- "Gesprächs-Token holen" --> EL
    BE -- "E-Mail senden" --> BR
    CRON -- "GET /api/cron/reminders" --> BE
```

**Wichtig:** Der Audio-Strom geht direkt zwischen Browser und ElevenLabs. Unser Backend sieht keine
Audiodaten. Es stellt nur die Fachfunktionen („Tools“) bereit, die der Agent im Gespräch aufruft. Der
API-Schlüssel von ElevenLabs bleibt auf dem Server. Der Browser bekommt nur ein kurzlebiges
Gesprächs-Token (ADR-03).

## 2. Verteilung (Deployment)

```mermaid
flowchart LR
    subgraph Nutzer["Endgerät"]
        B["Browser"]
    end
    subgraph Vercel["Vercel"]
        F["Projekt ki-rufbot<br/>Next.js 16 (SSR + statisch)"]
        S["Projekt ki-rufbot-backend<br/>FastAPI als Python-Serverless-Funktion"]
        C["Cron-Job"]
    end
    subgraph Neon["Neon (eu-central-1, Frankfurt)"]
        P[("PostgreSQL<br/>Schema per Alembic")]
    end
    E["ElevenLabs"]
    M["Brevo"]

    B -->|HTTPS| F
    B -->|HTTPS, CORS| S
    C --> S
    S -->|psycopg, TLS, ohne eigenen Pool| P
    S --> E
    S --> M
    B <-->|Audio| E
```

| Knoten | Technik | Konfiguration |
|---|---|---|
| Frontend | Next.js 16, React 19, Tailwind 4 | `NEXT_PUBLIC_API_BASE_URL` (nur öffentliche Adresse) |
| Backend | FastAPI, SQLAlchemy 2, Pydantic 2 | Geheimnisse nur als Umgebungsvariablen in Vercel |
| Datenbank | Neon PostgreSQL (lokal: SQLite) | Migrationen vor jedem Backend-Deploy (`scripts/migrate_remote_db.ps1`) |
| CI | GitHub Actions | Backend, Frontend, E2E bei jedem Push |

Details: [DEPLOYMENT.md](../DEPLOYMENT.md).

## 3. Komponenten und Schichten

### 3.1 Backend: Schichtenarchitektur

```mermaid
flowchart TB
    subgraph API["API-Schicht – app/api/routes (dünn: HTTP, Rechte, Validierung)"]
        R1["appointments · callbacks · conversations<br/>calendar · knowledge · dashboard"]
        R2["public · voice · cron"]
        R3["auth · settings · search · customers<br/>quality · activity · export"]
    end
    subgraph DEPS["app/api/deps.py"]
        D["DbSession · CurrentUser · AdminUser"]
    end
    subgraph SVC["Fachlogik – app/services"]
        S1["appointment_service<br/>(Zustandsautomat)"]
        S2["calendar_service<br/>(Zeitfenster, Konflikte)"]
        S3["callback_service · conversation_service"]
        S4["knowledge_service<br/>(Bot-Suche) · routine_services<br/>(Direktbuchung)"]
        S5["notification_service · retention_service<br/>activity_service · search_service<br/>customer_service · quality_service"]
        S6["analytics_service · dashboard_service<br/>export_service · user_service · company_service"]
    end
    subgraph ADP["Adapter zu externen Diensten"]
        V["app/voice<br/>tools.py (Tool-Definitionen + Handler)<br/>providers.py (ElevenLabs …)"]
        N["app/notifications<br/>providers.py (Brevo, Demo)<br/>templates.py"]
    end
    subgraph DATA["Datenschicht"]
        M["app/models (SQLAlchemy)"]
        SC["app/schemas (Pydantic)"]
        DBS["app/database (Engine, Session)"]
    end
    CORE["app/core<br/>config · security · errors · time · rate_limit"]

    API --> DEPS
    API --> SVC
    API --> V
    V --> SVC
    SVC --> N
    SVC --> M
    API --> SC
    M --> DBS
    SVC -.-> CORE
    API -.-> CORE
```

**Abhängigkeitsregel:** Abhängigkeiten zeigen nur nach unten. Services kennen kein HTTP: Sie werfen
`DomainError`, und erst `main.py` übersetzt ihn in einen Statuscode. Modelle kennen keine Services.
Externe Dienste sind nur über Adapter mit Schnittstelle (`Protocol`) erreichbar (ADR-05).

| Komponente | Verantwortung | Wichtige Schnittstelle |
|---|---|---|
| `routes/*` | HTTP-Endpunkte, Rechteprüfung, Ein-/Ausgabeschemas | REST unter `/api/...` |
| `appointment_service` | Terminanfragen, erlaubte Statuswechsel, Reservieren und Freigeben von Zeitfenstern | `create_appointment`, `propose_slot`, `change_status`, `record_change_request`, `auto_confirm_routine`, `rebook_routine`, `delete_finished` |
| `routine_services` | Regeln der Direktbuchung (ADR-13): Leistung aus Freitext erkennen, Problemhinweise erkennen, Freigabe der Werkstatt prüfen, eigene Leistungen der Werkstatt erkennen (US-39) | `is_auto_confirmable`, `recognized_services`, `choices` |
| `calendar_service` | Freie Zeitfenster aus Öffnungszeiten, Terminen und Sperrzeiten, Konfliktprüfung | `free_slots`, `ensure_slot_free` |
| `knowledge_service` | Suche für den Bot (Normalisierung, Gewichtung von Titel und Schlüsselwörtern; von Modell- und Marken-Einträgen wie „Ölmenge …“ oder „Zahnriemen …“ nur der beste, bei Gleichstand keiner; Synonyme aus `knowledge_synonyms` und Hörfehler mit einem abweichenden Buchstaben zählen halb, US-40/42) | `search` |
| `urgency` | Erkennt dringende Anrufe aus Angabe der KI und festen Wortmustern; der Bot markiert damit Anfrage und Gespräch (US-43, ADR-19) | `detect`, `decide` |
| `service_durations` | Dauer eines Termins je Leistung (feste Werte passend zur Wissensbasis, mehrere Leistungen addiert, sonst Standarddauer; US-44) | `minutes_for` |
| `voice/tools.py` | 6 Tools für den Agenten: Definition (JSON-Schema) und Ausführung, Prüfung, dass sie zum Gespräch gehören | `execute_tool(db, conversation_id, name, args)` |
| `notification_service` | Mailtext erzeugen, über Provider senden, jeden Versuch protokollieren | `notify(...)`, `send_reminders(...)` |
| `retention_service` | Löschfrist (90 Tage) für abgeschlossene Vorgänge | `purge_expired` |
| `activity_service` | Verlauf „wer hat was wann“; Admin-Übersicht über alle Vorgänge (US-41) | `log`, `history`, `overview`, `remove_for`, `marker_message` |

### 3.2 Frontend

```mermaid
flowchart TB
    subgraph APP["app/ (Next.js App Router)"]
        SITE["(site)/ – öffentliche Webseite<br/>Start, Leistungen, FAQ, Kontakt, Termin-Status,<br/>Impressum, Datenschutz"]
        LOGIN["login/"]
        DASH["dashboard/ – geschützt<br/>Übersicht, Termine, Rückrufe, Gespräche, Kalender,<br/>Wissensbasis, Statistik, KI-Qualität, Tagesplan,<br/>Kunden, Kunde, Einstellungen"]
    end
    subgraph COMP["components/"]
        C1["site/ · voice/VoiceDemo"]
        C2["appointments/ · calendar/ · charts/ · settings/"]
        C3["search/ · activity/ · live/ · layout/ · lists/ · theme/ · ui/"]
    end
    subgraph LIB["lib/"]
        L1["api.ts – einziger HTTP-Zugang, Token, Fehlertexte"]
        L2["types.ts – Typen passend zu den Backend-Schemas"]
        L3["labels.ts · format.ts · services.ts · voice.ts · alertSettings.ts · theme.ts"]
    end
    SITE --> C1
    DASH --> C2 & C3
    C1 & C2 & C3 --> L1
    L1 --> L2
    C1 -. "@elevenlabs/react" .-> EXT["ElevenLabs SDK"]
```

Das Frontend hat keine eigene Fachlogik, die das Backend nicht auch prüft. Erlaubte Statuswechsel
werden im Frontend nur zur Anzeige gespiegelt (`lib/labels.ts`). Dass beide gleich sind, sichert der
Test FE-UT-LBL-01.

## 4. Verhalten: Sequenzdiagramme

### 4.1 Terminanfrage per Sprach-KI (UC-02)

```mermaid
sequenceDiagram
    autonumber
    actor K as Anrufende/r
    participant FE as Browser (VoiceDemo)
    participant BE as Backend
    participant EL as ElevenLabs-Agent
    participant DB as Datenbank

    K->>FE: „Jetzt mit unserem Rufbot sprechen“ (nach KI-Hinweis)
    FE->>BE: POST /api/voice/session
    BE->>BE: Rate-Limit je IP (10/h)
    BE->>EL: Gesprächs-Token anfordern (API-Key im Header)
    EL-->>BE: conversation token
    BE->>DB: Conversation anlegen (Status laufend)
    BE-->>FE: conversation_id, voice_token (JWT, nur für Tools), ElevenLabs-Token, Datums-Kontext
    FE->>EL: Verbindung aufbauen (Audio)
    K->>EL: „Ich brauche eine Inspektion nächste Woche“
    EL->>FE: Client-Tool check_availability(...)
    FE->>BE: POST /api/voice/tools/check_availability (Bearer voice_token)
    BE->>DB: Öffnungszeiten, Termine, Sperrzeiten lesen
    BE-->>FE: freie Zeitfenster
    FE-->>EL: Ergebnis
    EL->>K: „Dienstag 9:00 oder Mittwoch 13:30?“
    K->>EL: „Dienstag, Erika Muster, 0170 1234567“
    EL->>FE: create_appointment_request(...)
    FE->>BE: POST /api/voice/tools/create_appointment_request
    BE->>BE: Nummer normalisieren, Fenster prüfen
    BE->>DB: Terminanfrage (vorgeschlagen) + Kalender (reserviert) + Verlauf „KI-Assistent“
    alt freigegebene Routineleistung ohne Problemhinweis (ADR-13)
        BE->>DB: Status bestätigt, Kalender bestätigt, Bestätigungsmail
        BE-->>FE: Vorgangsnummer NW-…, confirmed true
        FE-->>EL: Ergebnis
        EL->>K: „Ihr Termin NW-… ist verbindlich gebucht.“
    else sonst
        BE-->>FE: Vorgangsnummer NW-…, confirmed false
        FE-->>EL: Ergebnis
        EL->>K: „Ihre Anfrage NW-… ist aufgenommen, die Werkstatt bestätigt sie.“
    end
    EL->>FE: save_conversation_summary(...)
    FE->>BE: POST /api/voice/tools/save_conversation_summary
    K->>FE: Auflegen
    FE->>BE: POST /api/voice/session/end (optional Verlauf)
    BE->>DB: Ende setzen, Status offen, solange Anfragen offen sind (direkt gebuchte Termine zählen nicht)
```

### 4.2 Bestätigung im Dashboard mit E-Mail (UC-05)

```mermaid
sequenceDiagram
    autonumber
    actor M as Mitarbeiter/in
    participant FE as Dashboard
    participant API as routes/appointments
    participant AS as appointment_service
    participant CS as calendar_service
    participant NS as notification_service
    participant P as EmailProvider (Brevo/Demo)
    participant DB as Datenbank

    M->>FE: Status „Bestätigen“, Häkchen „Kunde informieren“
    FE->>API: POST /api/appointments/ID/status (status bestaetigt, notify true)
    API->>API: CurrentUser prüfen (JWT)
    API->>AS: change_status(...)
    AS->>AS: Übergang erlaubt? (ALLOWED_TRANSITIONS)
    AS->>CS: Kalendereintrag reserviert → bestätigt
    AS->>DB: speichern
    API->>DB: Verlauf „Status geändert: Bestätigt“ (Name)
    API->>NS: notify(appointment, TERMIN_BESTAETIGT)
    NS->>P: send(to, subject, text)
    alt Versand ok
        P-->>NS: message id
        NS->>DB: Notification (gesendet bzw. simuliert)
    else Fehler beim Anbieter
        P-->>NS: NotificationSendError
        NS->>DB: Notification (fehlgeschlagen, Grund)
    end
    API-->>FE: aktualisierte Terminanfrage (inkl. Benachrichtigungen)
```

### 4.3 Kunde sagt über die Statusseite ab (UC-04)

```mermaid
sequenceDiagram
    actor K as Kunde
    participant FE as /termin (Statusseite)
    participant BE as routes/public
    participant AS as appointment_service
    participant DB as Datenbank

    K->>FE: Vorgangsnummer + Telefonnummer
    FE->>BE: POST /api/public/appointment-status
    BE->>BE: Rate-Limit, Nummer normalisieren
    BE->>DB: Anfrage mit Nummer UND Telefon suchen
    alt nicht gefunden oder Telefon falsch
        BE-->>FE: 404 „nicht gefunden“ (gleiche Meldung)
    else gefunden
        BE-->>FE: Status, Termin, Leistung (ohne Name/Telefon/Mail)
        K->>FE: „Termin absagen“ → Rückfrage bestätigt
        FE->>BE: POST /api/public/appointment-cancel
        BE->>AS: change_status(storniert), Grund als Notiz
        AS->>DB: Status storniert, Kalender freigegeben, Verlauf „Kunde“
        BE-->>FE: neuer Status
    end
```

### 4.4 Täglicher Erinnerungslauf

```mermaid
sequenceDiagram
    participant C as Vercel Cron
    participant BE as routes/cron
    participant NS as notification_service
    participant DB as Datenbank
    C->>BE: GET /api/cron/reminders (Bearer CRON_SECRET)
    BE->>BE: Geheimnis prüfen (sonst 401 bzw. 503 ohne Konfiguration)
    BE->>NS: send_reminders(now)
    NS->>DB: bestätigte Termine morgen mit E-Mail, ohne bisherige Erinnerung
    loop je Termin
        NS->>DB: Notification TERMIN_ERINNERUNG + Verlauf „System“
    end
    BE-->>C: Anzahl versendeter Erinnerungen
```

## 5. Datenmodell

```mermaid
erDiagram
    CONVERSATION ||--o{ APPOINTMENT_REQUEST : "führt zu (SET NULL)"
    CONVERSATION ||--o{ CALLBACK_REQUEST : "führt zu (SET NULL)"
    APPOINTMENT_REQUEST ||--o| CALENDAR_EVENT : "reserviert (CASCADE)"
    APPOINTMENT_REQUEST ||--o{ NOTIFICATION : "benachrichtigt (CASCADE)"
    APPOINTMENT_REQUEST ||--o{ ACTIVITY_LOG : "Verlauf (logisch)"
    CALLBACK_REQUEST ||--o{ ACTIVITY_LOG : "Verlauf (logisch)"
    CONVERSATION ||--o{ CONVERSATION_TOOL_CALL : "protokolliert (CASCADE)"
    CUSTOMER ||--o{ CONVERSATION : "Telefonnummer (logisch)"
    CUSTOMER ||--o{ APPOINTMENT_REQUEST : "Telefonnummer (logisch)"
    CUSTOMER ||--o{ CALLBACK_REQUEST : "Telefonnummer (logisch)"

    CONVERSATION_TOOL_CALL {
        int id PK
        int conversation_id FK
        string tool "search_knowledge, create_appointment_request …"
        bool ok
        string detail "Frage bzw. Fehlercode, keine Kundendaten"
    }
    CUSTOMER {
        int id PK "Kundennummer K-(10000+id), nie wiederverwendet"
        string phone UK "+49…"
        string name "letzter Kontakt"
        string email
    }

    CONVERSATION {
        int id PK
        enum channel "web, telefon, manuell"
        enum status "laufend, offen, erledigt"
        enum category "terminwunsch, rueckrufwunsch, allgemeine_frage, sonstiges"
        enum marker "dringend, unfall_versicherung, wartet_auf_teile, rueckfrage_kunde (optional)"
        string caller_name
        string caller_phone
        text summary
        text next_steps
        text transcript "nur wenn store_transcripts"
        datetime started_at
        datetime ended_at
    }
    APPOINTMENT_REQUEST {
        int id PK
        int conversation_id FK
        string reference_code UK "NW-xxxxx"
        string customer_name
        string customer_phone "+49…"
        string customer_email
        string service_type
        datetime requested_start
        datetime requested_end
        enum status "offen … storniert"
        enum marker "optional, wie CONVERSATION"
        text staff_note
        text change_request
    }
    CALENDAR_EVENT {
        int id PK
        int appointment_request_id FK,UK
        string title
        datetime start
        datetime end
        enum event_type "termin, blocker (Sperrzeit)"
        enum status "reserviert, bestaetigt"
    }
    CALLBACK_REQUEST {
        int id PK
        int conversation_id FK
        string name
        string phone
        text reason
        string preferred_time
        enum status "offen, in_bearbeitung, erledigt"
        enum marker "optional, wie CONVERSATION"
    }
    NOTIFICATION {
        int id PK
        int appointment_request_id FK
        enum event
        enum channel "email, sms"
        string recipient
        enum status "gesendet, simuliert, fehlgeschlagen"
        string provider
        text error
    }
    ACTIVITY_LOG {
        int id PK
        string entity_type "appointment, callback"
        int entity_id
        string message
        string actor "Name, KI-Assistent, Kunde, System"
    }
    KNOWLEDGE_BASE_ENTRY {
        int id PK
        enum category
        string title
        text content
        string keywords
        bool is_active
    }
    COMPANY_SETTINGS {
        int id PK "genau 1 Zeile"
        string name
        json opening_hours
        int appointment_slot_minutes
        bool store_transcripts
        json auto_confirm_services "direkt buchbare Leistungen"
        json custom_routine_services "eigene Leistungen (US-39)"
    }
    USER {
        int id PK
        string email UK
        string full_name
        string hashed_password "bcrypt"
        enum role "admin, staff"
        bool is_active
    }
```

Alle Tabellen haben zusätzlich `created_at` und `updated_at` (`TimestampMixin`). Das Schema entsteht
nur über Alembic-Migrationen (`backend/migrations/versions/`). `ACTIVITY_LOG` hat bewusst keinen
Fremdschlüssel, weil ein Eintrag zu zwei verschiedenen Tabellen gehören kann. Das Löschen übernehmen
die Services (abgesichert durch Test ACT-04).

## 6. Klassenentwurf zentraler Teile

### 6.1 Austauschbare Anbieter (Strategy/Adapter)

```mermaid
classDiagram
    class VoiceProvider {
        <<Protocol>>
        +name: str
        +is_configured() bool
        +create_client_credentials() dict
    }
    class ElevenLabsProvider {
        -api_key
        -agent_id
        -client: httpx.Client
        +create_client_credentials() dict
    }
    class OpenAIRealtimeProvider {
        +create_client_credentials() dict
    }
    class DisabledProvider {
        +create_client_credentials() dict  «wirft 503»
    }
    VoiceProvider <|.. ElevenLabsProvider
    VoiceProvider <|.. OpenAIRealtimeProvider
    VoiceProvider <|.. DisabledProvider

    class EmailProvider {
        <<Protocol>>
        +name: str
        +send(to_email, to_name, subject, text) SendResult
    }
    class BrevoEmailProvider {
        -api_key
        -sender_email
        +send(...) SendResult
    }
    class DemoEmailProvider {
        +send(...) SendResult  «simuliert»
    }
    class SendResult {
        +status: NotificationStatus
        +message_id: str?
    }
    EmailProvider <|.. BrevoEmailProvider
    EmailProvider <|.. DemoEmailProvider
    EmailProvider ..> SendResult
    BrevoEmailProvider ..> NotificationSendError : wirft

    class Settings {
        +voice_provider
        +email_provider
        +retention_days = 90
    }
    Settings <.. get_voice_provider : liest
    Settings <.. get_email_provider : liest
    get_voice_provider ..> VoiceProvider : erzeugt
    get_email_provider ..> EmailProvider : erzeugt
```

Die Fabrikfunktionen `get_voice_provider` und `get_email_provider` wählen die Implementierung über die
Konfiguration aus. Ohne Zugangsdaten bekommt man `DisabledProvider` bzw. `DemoEmailProvider`. Das ist
der Demo-Modus, in dem auch alle Tests laufen.

### 6.2 Tools der Sprach-KI

```mermaid
classDiagram
    class ToolRegistry {
        <<Modul>>
        +TOOL_DEFINITIONS: list
        +TOOL_HANDLERS: dict
        +execute_tool(db, conversation_id, name, args) ToolResult
    }
    class ToolResult {
        <<dict>>
        ok / error, message, Daten
    }
    ToolRegistry ..> ToolResult
    ToolRegistry --> knowledge_service : search_knowledge
    ToolRegistry --> calendar_service : check_availability
    ToolRegistry --> appointment_service : create_ / reschedule_appointment_request
    ToolRegistry --> callback_service : create_callback_request
    ToolRegistry --> conversation_service : save_conversation_summary
```

Eine Liste definiert jedes Tool genau einmal. Dieselben Definitionen nutzt das Skript zum Anlegen der
Tools bei ElevenLabs (`voice-agent/`), und das Frontend bekommt sie unter `GET /api/voice/tools`.
Fachliche Fehler wie „Fenster belegt“ oder „Nummer ungültig“ kommen als Ergebnis mit `error` und
Hinweistext zurück, nicht als Ausnahme. So kann der Agent im Gespräch reagieren (AT-05, AT-08).

## 7. Zustände und Abläufe

- **Terminanfrage:** Zustandsdiagramm in [PRODUCT_REQUIREMENTS.md §8](../requirements/PRODUCT_REQUIREMENTS.md#8-zustandsmodell-terminanfrage).
- **Rückruf:** offen → in_bearbeitung → erledigt; von „erledigt“ zurück nur durch einen Admin (US-41, ADR-18).
- **Gespräch:**

```mermaid
stateDiagram-v2
    [*] --> laufend: POST /voice/session
    [*] --> offen: Mitarbeiter erfasst Gespräch manuell
    laufend --> erledigt: KI meldet Anliegen erledigt, keine offene Anfrage/Rückruf (save_conversation_summary)
    laufend --> offen: KI meldet Folgearbeit, oder Ende ohne Zusammenfassung (zur Sichtung)
    laufend --> offen: über 15 min ohne Ende (Verbindung abgebrochen)
    offen --> erledigt: Mitarbeiter, oder automatisch, wenn die letzte offene Anfrage abgeschlossen wird
    erledigt --> offen: eine Anfrage ist wieder offen (Änderungswunsch, Admin öffnet Rückruf) oder Mitarbeiter
    erledigt --> [*]: Löschen (von Hand oder nach Löschfrist)
```

Die automatischen Übergänge setzt `app/models/conversation_sync.py` bei jeder Statusänderung einer Anfrage
(ADR-17); ein laufendes Gespräch und ein Gespräch ohne Anfragen bleiben dabei unberührt.

**Aktivitätsdiagramm – Löschfrist** (läuft bei jedem Abruf der Übersicht und täglich):

```mermaid
flowchart TD
    A([Start purge_expired]) --> B{"Terminanfrage abgeschlossen<br/>und älter als 90 Tage?"}
    B -- ja --> C[Anfrage + Kalender + Benachrichtigungen löschen<br/>Verlauf löschen]
    B -- nein --> D[behalten]
    C --> E{"Rückruf erledigt und älter als 90 Tage?"}
    D --> E
    E -- ja --> F[Rückruf + Verlauf löschen]
    E -- nein --> G[behalten]
    F --> H{"Gespräch älter als 90 Tage und<br/>ohne verbleibende Anfrage/Rückruf?"}
    G --> H
    H -- ja --> I[Gespräch löschen]
    H -- nein --> J[behalten]
    I --> K([Anzahl gelöschter Datensätze])
    J --> K
```

## 8. Entwurfsprinzipien und wo sie umgesetzt sind

| Prinzip | Umsetzung im Code | Literatur |
|---|---|---|
| **Schichten / Separation of Concerns** | routes → services → models; Services ohne HTTP | Buschmann et al. 1996 (Layers); Martin 2017 |
| **Hohe Kohäsion, lose Kopplung** | Ein Service pro Fachobjekt; externe Dienste nur über `Protocol` | Parnas 1972; Martin 2017 |
| **Dependency Inversion** | Services hängen von `EmailProvider` ab, nicht von Brevo | Martin 2017 (SOLID) |
| **Strategy + Factory** | Anbieter per Konfiguration austauschbar | Gamma et al. 1994 |
| **Single Source of Truth** | Tool-Definitionen, Statusübergänge, Öffnungszeiten je an einer Stelle | Hunt & Thomas 1999 (DRY) |
| **Fail-safe defaults** | Ohne Schlüssel: Demo-Modus; ohne Cron-Geheimnis: Endpunkt gesperrt (503) | Saltzer & Schroeder 1975 |
| **Least privilege** | Rollen admin/staff; Gesprächs-Token darf nur Tools des eigenen Gesprächs | Saltzer & Schroeder 1975; OWASP ASVS |
| **Datenschutz durch Technik** | Kein Transkript standardmäßig, Löschfrist, Statusseite ohne Personendaten | DSGVO Art. 25 |
| **Testbarkeit** | Reine Funktionen (Kalender, Zustandsautomat), Abhängigkeiten per Parameter (`now`, `provider`) | Feathers 2004 |

Quellen: [DECISIONS.md – Literatur](DECISIONS.md#literatur).

## 9. Querschnittsthemen

| Thema | Lösung | Wo |
|---|---|---|
| Authentifizierung | JWT (HS256) nach Login, bcrypt-Hashes; getrennter Token-Typ („scope“) für Sprachgespräche | `core/security.py`, `api/deps.py` |
| Autorisierung | `CurrentUser` / `AdminUser` als Abhängigkeit je Endpunkt | `api/deps.py` |
| Missbrauch | Begrenzung für Login, Gesprächsstart, Statusseite (In-Memory je Instanz, ADR-09) | `core/rate_limit.py` |
| Eingaben | Pydantic-Schemas mit Längen- und Formatgrenzen; Telefonnummern normalisiert | `schemas/`, `services/phone.py` |
| Fehler | `DomainError` (fachlich) → einheitliche JSON-Antwort `{"detail": …}`; deutsche Texte im Frontend | `core/errors.py`, `main.py`, `lib/api.ts` |
| Zeit | Alle Zeiten in Firmenzeit Europe/Berlin ohne Zeitzonenangabe (`now_local`) | `core/time.py` (ADR-10) |
| HTTP-Sicherheit | CORS nur für die Frontend-Adresse; Header `nosniff`, `DENY`, `no-referrer` | `main.py` |
| Konfiguration | Nur Umgebungsvariablen; `.env` nie im Repository; Beispiel in `.env.example` | `core/config.py` |
