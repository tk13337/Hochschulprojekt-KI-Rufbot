---
file: design
kind: Architektur und Entwurf
title: Architektur- und Entwurfsdokumentation
subtitle: KI-Rufbot – KI-Telefonassistent für eine Kfz-Werkstatt
---

# Einleitung

## Zweck des Dokuments

Dieses Dokument beschreibt, wie der KI-Rufbot aufgebaut ist und warum. Es baut auf der
Anforderungsspezifikation auf, die IDs wie `US-03` oder `NFR-04` verweisen dorthin. Es dient drei
Zielen:
1. Neue Teammitglieder sollen das System verstehen und weiterentwickeln können.
2. Die Architekturentscheidungen sollen nachvollziehbar begründet sein.
3. Jede Anforderung soll bis zu ihrer Realisierung im Code verfolgbar sein.

Es ist das Hauptergebnis der Rolle „Systemarchitektur und Entwurf“ (Kursbeschreibung §3.1) und
enthält:
- **(a)** die Begründung der Wahl von Modelltypen und Beschreibungssprachen
- **(b)** Architektur, Detailentwurf und Datenmodell

## Bewertungskriterien und wo sie erfüllt werden

| Kriterium (Kursbeschreibung §7.2 und §8) | Wo in diesem Dokument |
|---|---|
| High-Level-Struktur (Module, Konnektoren) und Verhalten modelliert | Systemkontext, Verteilung, Bausteinsicht (Komponenten und Konnektoren), Laufzeitsicht (Sequenzdiagramme) |
| Detailebene: Struktur (Klassendiagramme) und Verhalten (Aktivitäts-/Sequenzdiagramme) | Detailentwurf (Klassen-, Zustands-, Aktivitätsdiagramm), Datenmodell (ER), Laufzeitsicht |
| Architekturwahl begründet | Architekturtreiber, Architekturentscheidungen (16 ADRs mit Alternativen und Literatur) |
| Traceability Anforderung → Realisierung | Rückverfolgbarkeit Anforderung → Realisierung |
| Schnittstellen klar definiert | Schnittstellen (Prinzipien und alle Endpunkte mit Zugriffsschutz) |
| Notation konsistent und korrekt | Wahl der Modelltypen; alle Diagramme in UML bzw. ER-Notation, aus dem Code abgeleitet |
| Gute Entwurfsprinzipien (Modularisierung, Information Hiding, lose Kopplung, hohe Kohäsion) | Entwurfsprinzipien |

# Wahl der Modelltypen und Beschreibungssprachen

Für jede Frage an die Architektur wurde der Modelltyp gewählt, der sie am direktesten beantwortet.
Als Sprache dient durchgängig **UML 2.5** (OMG 2017). Für das Datenmodell wird die
**Entity-Relationship-Notation** in Krähenfußschreibweise verwendet. Beide sind Standard in Lehre
und Praxis und damit für Außenstehende ohne Erklärung lesbar.

| Frage | Modelltyp | Warum dieser Typ | Alternative und warum nicht |
|---|---|---|---|
| Mit welchen Personen und Systemen arbeitet der Rufbot zusammen? | Kontextdiagramm | Zeigt die Systemgrenze und alle externen Dienste auf einer Seite | Komponentendiagramm: zeigt zu viel Innenleben für diese Frage |
| Wo läuft welcher Teil, und über welche Verbindung? | Verteilungsdiagramm | Hosting, Datenbank und Cron sind wesentliche Entwurfsentscheidungen (ADR-07) | Nur Text: Verbindungen und Protokolle wären schwer erkennbar |
| Aus welchen Bausteinen besteht das System, und wer darf wen aufrufen? | Komponentendiagramm mit Schichten | Macht die Abhängigkeitsregel der Schichtenarchitektur sichtbar | Paketdiagramm: zeigt Ordner, aber nicht die erlaubten Aufrufrichtungen |
| Wie arbeiten Browser, Backend, Sprach-KI und Datenbank in einem Ablauf zusammen? | Sequenzdiagramm | Zeitliche Reihenfolge und Verantwortlichkeiten über mehrere Beteiligte | Aktivitätsdiagramm: zeigt nicht, welcher Beteiligte was tut |
| Welche Daten werden gespeichert, und wie hängen sie zusammen? | ER-Diagramm | Tabellen, Schlüssel, Kardinalitäten und Löschverhalten (CASCADE, SET NULL) | Klassendiagramm: Fremdschlüssel und Löschregeln nicht direkt darstellbar |
| Wie sind austauschbare Anbieter und die Bot-Tools aufgebaut? | Klassendiagramm | Schnittstellen (`Protocol`), Implementierungen und Abhängigkeiten | Nur Code: Muster (Strategy/Adapter) nicht auf einen Blick erkennbar |
| Welche Statuswechsel sind erlaubt? | Zustandsdiagramm | Die Geschäftsregeln sind ein Zustandsautomat (`ALLOWED_TRANSITIONS`) | Tabelle: weniger anschaulich, Endzustände schlechter erkennbar |
| Wie läuft eine Regel mit Verzweigungen ab (Löschfrist)? | Aktivitätsdiagramm | Entscheidungen und Reihenfolge eines Algorithmus | Sequenzdiagramm: keine Verzweigungslogik im Vordergrund |
| Welche Endpunkte gibt es, mit welchem Schutz? | Tabelle, aus dem Code erzeugt | Vollständig und immer aktuell; ergänzt die OpenAPI-Beschreibung | Von Hand gepflegte Liste: veraltet schnell |
| Warum wurde so entschieden? | Architecture Decision Records | Kontext, Alternativen, Konsequenzen und Quellen je Entscheidung (Nygard 2011) | Fließtext: Begründungen gehen zwischen Beschreibungen unter |

**Werkzeug:** Alle Diagramme sind in **Mermaid** geschrieben, einer Textsprache für Diagramme.
Dafür gibt es drei Gründe:
- Die Diagramme liegen als Text neben dem Code im Repository und werden mit ihm versioniert.
- Änderungen sind im Diff sichtbar und laufen durch dasselbe Review wie der Code.
- GitHub zeigt sie ohne Zusatzwerkzeug an.

Grafische Werkzeuge wie draw.io wurden verworfen. Ihre Dateien lassen sich im Review nicht
vergleichen und veralten unbemerkt. Alle Diagramme wurden aus dem tatsächlichen Code abgeleitet.
Ändert sich der Code, wird das Diagramm im selben Commit angepasst.

**Aufbau des Dokuments:** Die Gliederung folgt den Sichten von Bass, Clements und Kazman (2021) und
der Vorlage arc42 (Starke & Hruschka 2023): Kontext, Verteilung, Bausteine, Laufzeit, Daten,
Detailentwurf, Schnittstellen, Prinzipien, Querschnittskonzepte und Entscheidungen.

# Architekturtreiber

Die Architektur wird von den folgenden Anforderungen und Randbedingungen bestimmt. Sie sind der
Maßstab für die Architekturentscheidungen am Ende des Dokuments.

| Treiber | Herkunft | Auswirkung auf die Architektur |
|---|---|---|
| Die KI darf nichts erfinden und keine Termine zusagen | NFR-02, US-02, US-03 | Fachlogik und Daten liegen ausschließlich im eigenen Backend. Die KI greift nur über definierte Tools darauf zu (ADR-03, ADR-06). |
| Schutz von Kundendaten | NFR-03, NFR-04, SH-4 | Schlüssel nur auf dem Server, Rollen, Datensparsamkeit, Löschfrist (ADR-08, ADR-11) |
| Keine laufenden Kosten | NFR-07 | Serverless-Hosting im Free-Tarif, Demo-Modus ohne Schlüssel (ADR-05, ADR-07) |
| Austauschbare Anbieter | NFR-09 | Externe Dienste hinter Schnittstellen (ADR-05) |
| Wartbarkeit durch mehrere Personen | NFR-08 | Schichten, ein Service je Fachobjekt, automatisierte Prüfungen (ADR-02) |
| Gleiche Regeln für KI, Dashboard und Statusseite | US-03, US-07, US-09 | Gemeinsame Service-Schicht für alle Zugänge (ADR-02) |
| Echte Telefonnummer kostet Geld | Projektrahmen | Gespräch im Browser statt per Telefon (ADR-04) |

# Systemkontext

<!-- include: ../architecture/ARCHITECTURE.md | from: 1. Systemkontext | level: 1 -->

# Verteilung

<!-- include: ../architecture/ARCHITECTURE.md | from: 2. Verteilung | level: 1 -->

# Bausteinsicht

Das System besteht aus zwei getrennt ausgelieferten Anwendungen (ADR-01): dem Backend mit der
gesamten Fachlogik und dem Frontend mit Webseite, Statusseite und Dashboard. Das Backend folgt einer
Schichtenarchitektur (ADR-02). Das Frontend ist nach Seiten (Routen) und wiederverwendbaren
Komponenten gegliedert.

<!-- include: ../architecture/ARCHITECTURE.md | from: 3. Komponenten und Schichten | level: 1 -->

# Laufzeitsicht

Die Sequenzdiagramme zeigen das Zusammenspiel der Bausteine in den vier wichtigsten Abläufen. Diese
Abläufe decken die Use Cases UC-02, UC-04 und UC-05 sowie die automatische Erinnerung (US-11) ab.

<!-- include: ../architecture/ARCHITECTURE.md | from: 4. Verhalten | level: 1 -->

# Datenmodell

<!-- include: ../architecture/ARCHITECTURE.md | from: 5. Datenmodell | level: 1 -->

# Detailentwurf

## Klassenentwurf zentraler Teile

<!-- include: ../architecture/ARCHITECTURE.md | from: 6. Klassenentwurf | level: 2 -->

## Zustände und Abläufe

<!-- include: ../architecture/ARCHITECTURE.md | from: 7. Zustände und Abläufe | level: 2 -->

# Schnittstellen

## Prinzipien der REST-API

- **Pfade:** Alle Endpunkte liegen unter `/api` und sprechen JSON. Fehler haben einheitlich die Form
  `{"detail": "…"}` mit deutscher Meldung.
- **Zugriffsklassen:**
  - *öffentlich*: Webseite, Statusseite, Gesprächsstart
  - *Mitarbeitende*: JWT des Dashboards
  - *Admin*: zusätzlich die Rolle `admin`
  - *Gesprächs-Token*: nur Tools und Ende des eigenen Gesprächs
  - *Cron-Geheimnis*: nur der tägliche Erinnerungslauf
- **Validierung:** Jede Ein- und Ausgabe ist als Pydantic-Schema typisiert (`backend/app/schemas`).
  Ungültige Eingaben ergeben 422, fachliche Konflikte 409 (z. B. Doppelbuchung), fehlende Rechte
  401 bzw. 403.
- **Tool-Schnittstelle:** Die 6 Tools der Sprach-KI haben je ein JSON-Schema, das genau einmal in
  `backend/app/voice/tools.py` definiert ist (Detailentwurf). Sie sind über
  `POST /api/voice/tools/{tool_name}` erreichbar.
- **Externe Schnittstellen:**
  - ElevenLabs: Gesprächs-Token per HTTPS mit API-Key im Header
  - Brevo: transaktionale E-Mail per HTTPS
  - Vercel Cron: `GET` mit `Authorization: Bearer <Geheimnis>`

## Endpunkte

<!-- api-table -->

# Entwurfsprinzipien

Die folgenden Prinzipien wurden bewusst angewendet. Die Tabelle nennt jeweils, wo sie im Code
sichtbar sind.

<!-- include: ../architecture/ARCHITECTURE.md | from: 8. Entwurfsprinzipien | level: 1 -->

Zwei Beispiele für **Information Hiding** (Parnas 1972):
- Kein Service weiß, ob E-Mails über Brevo verschickt oder nur simuliert werden. Er kennt nur die
  Schnittstelle `EmailProvider`.
- Kein Teil des Frontends kennt Datenbankstrukturen. Es sieht nur die Schemas der REST-API.

**Lose Kopplung** zeigt sich darin, dass ein Anbieterwechsel nur eine neue Klasse und eine
Konfigurationsvariable erfordert. **Hohe Kohäsion** zeigt sich darin, dass jeder Service genau ein
Fachobjekt verantwortet.

# Querschnittliche Konzepte

<!-- include: ../architecture/ARCHITECTURE.md | from: 9. Querschnittsthemen | level: 1 -->

# Architekturentscheidungen

Wichtige Entscheidungen sind als Architecture Decision Records festgehalten (Nygard 2011). Jede
Entscheidung beschreibt:
- den **Kontext**
- die getroffene **Entscheidung**
- die verworfenen **Alternativen**
- die **Konsequenzen**, positive wie negative

Bekannte Grenzen werden offen benannt, etwa das Rate-Limit je Serverless-Instanz in ADR-09.

<!-- include: ../architecture/DECISIONS.md | to: Literatur | level: 1 -->

# Rückverfolgbarkeit Anforderung → Realisierung

Die Matrix ordnet jeder Anforderung die Architekturkomponente, die realisierenden Dateien in Backend
und Frontend sowie die prüfenden Tests zu. Dateipfade: `be/` steht für `backend/app/`, `fe/` für
`frontend/`.

<!-- include: ../requirements/REQUIREMENTS_TRACEABILITY.md | from: 1. Produktanforderungen | level: 1 -->

# Fazit

Der KI-Rufbot ist in Schichten aufgebaut. Die Fachlogik ist von HTTP, Datenbanktechnik und externen
Anbietern getrennt. Dadurch gelten dieselben Regeln für alle Zugänge: für die Sprach-KI, das
Dashboard, die Statusseite und den Cron-Job. Dieselbe Trennung macht das System ohne echte
Anbieter testbar.

Die Architektur ist in Kontext-, Verteilungs-, Baustein- und Laufzeitsicht modelliert. Der
Detailentwurf umfasst Klassen, Zustände, Aktivitäten, Datenmodell und Schnittstellen. Dreizehn ADRs
begründen die Entscheidungen mit Alternativen und Literatur.

Bekannte Grenzen sind:
- das Rate-Limit je Serverless-Instanz (ADR-09)
- die Abhängigkeit vom Gesprächsguthaben der Sprach-KI (ADR-03)
- eine einzige Zeitzone (ADR-10)
- die Wissenssuche gleicht nur Hörfehler mit einem abweichenden Buchstaben aus, nicht mit zweien (ADR-12)

Sie sind für den Einsatz in einer einzelnen Werkstatt vertretbar. Für einen größeren Betrieb sind
die Erweiterungen bereits benannt.

# Literatur {-}

<!-- include: ../architecture/DECISIONS.md | from: Literatur | level: 1 -->
- Object Management Group (2017): *Unified Modeling Language (UML) 2.5.1*.
- Starke, G., Hruschka, P. (2023): *arc42 – Template for Architecture Documentation*, https://arc42.org
