# Traceability-Matrix

**Stand:** 10.12.2026 · **Bezug:** PR-03, PR-06, PR-11, PR-36
Kette: **Herkunft (Feedback/Idee) → Anforderung → Architektur-Komponente → Code → Test**.
Pfade sind relativ zum Repository. `be/` = `backend/app/`, `fe/` = `frontend/`.
Herkunft „Idee“/„Team“ = Produktidee des Teams; `DEF-…` = aus einem gefundenen Fehler abgeleitet.

## 1. Produktanforderungen → Umsetzung → Test

| Anforderung | Herkunft | Komponente | Backend | Frontend | Tests |
|---|---|---|---|---|---|
| US-01 Auskunft | Idee | Wissenssuche, Tool | `be/services/knowledge_service.py`, `be/voice/tools.py` (`search_knowledge`) | `fe/components/voice/VoiceDemo.tsx` | AT-01, AT-02, UT-KB-01..20 |
| US-02 Nichts erfinden | Team | Tool, Systemprompt | `be/voice/tools.py`; `voice-agent/prompts/rufbot_system_prompt.md` | – | AT-06 |
| US-03 Termin anfragen | Idee | Terminanfragen, Kalender, Tool | `be/services/appointment_service.py`, `calendar_service.py`, `be/voice/tools.py` | `VoiceDemo.tsx` | AT-03, AT-08, CT-APPT-02/03, CT-TOOL-04 |
| US-04 Im Gespräch ändern | Team | Tool | `be/voice/tools.py` (`reschedule_appointment_request`) | – | AT-07, AT-14, CT-TOOL-06 |
| US-05 Rückrufwunsch | Idee | Rückrufe, Telefonnummern | `be/services/callback_service.py`, `phone.py` | – | AT-04, AT-05, CT-CB-02, UT-PHONE |
| US-06 Statusseite | Team | Öffentliche API | `be/api/routes/public.py` | `fe/app/(site)/termin/page.tsx`, `components/site/StatusCheck.tsx` | CT-STATUS-01..03, FE-CT-STATUS-01..05, E2E-03 |
| US-07 Absagen/Ändern | Team | Öffentliche API, Terminanfragen | `be/api/routes/public.py`, `appointment_service.py` (`change_status`, `record_change_request`) | `StatusCheck.tsx` | CT-SELF-01..08, E2E-03, E2E-04 |
| US-08 Liste Terminanfragen | Idee | Dashboard | `be/api/routes/appointments.py` | `fe/app/dashboard/termine/page.tsx` | CT-APPT-11, E2E-02 |
| US-09 Vorschlagen/Bestätigen | Idee | Zustandsautomat | `appointment_service.py` (`ALLOWED_TRANSITIONS`) | `termine/page.tsx`, `fe/lib/labels.ts` | UT-APPT-01/02, CT-APPT-05..08, FE-UT-LBL-01, E2E-02 |
| US-10 E-Mail an Kunden | Team | Benachrichtigungen | `be/services/notification_service.py`, `be/notifications/*` | `components/appointments/NotifyDialog.tsx`, `NotificationLog.tsx` | CT-NOTIF-01..08, FE-CT-NOTIF-01..04, MT-MAIL-01 |
| US-11 Erinnerung | Team | Cron, Benachrichtigungen | `be/api/routes/cron.py`, `notification_service.py` (`send_reminders`); `backend/vercel.json` | – | REM-01..04 |
| US-12 Rückrufe bearbeiten | Idee | Dashboard | `be/api/routes/callbacks.py` | `fe/app/dashboard/rueckrufe/page.tsx` | CT-CB-01, E2E-11 |
| US-13 Gespräche | DEF-010/011 | Gespräche | `be/services/conversation_service.py`, `be/api/routes/voice.py` | `fe/app/dashboard/gespraeche/page.tsx` | AT-09, AT-10, CT-VOICE-06, CT-CONV-01..03 |
| US-14 Suche, Kundenhistorie | Team 09.12. | Suche | `be/services/search_service.py`, `be/api/routes/search.py` | `components/search/*`, `fe/app/dashboard/kunde/page.tsx` | SRCH-01..05, E2E-10 |
| US-15 Verlauf | Team 09.12. | Verlauf | `be/services/activity_service.py`, `be/models/activity.py`, `be/api/routes/activity.py` | `components/activity/ActivityTimeline.tsx` | ACT-01..05, E2E-11 |
| US-16 Live-Hinweise | Team 09.12. | Dashboard | (nutzt `/api/dashboard/stats`) | `components/live/LiveAlerts.tsx`, `fe/lib/alertSettings.ts` | E2E-11 |
| US-17 Tagesplan | Team 09.12. | Dashboard | (nutzt Termine, Kalender, Rückrufe) | `fe/app/dashboard/tagesplan/page.tsx` | E2E-12 |
| US-18 Sperrzeiten | Team | Kalender | `be/services/calendar_service.py`, `be/api/routes/calendar.py` | `components/calendar/CalendarView.tsx` | CT-CAL-01/02, UT-CAL-01..07 |
| US-19 Wissensbasis pflegen | Idee | Wissensbasis | `be/api/routes/knowledge.py`, `knowledge_service.py` | `fe/app/dashboard/wissensbasis/page.tsx` | CT-KB-01/02, CT-PUB-02/03 |
| US-20 Benutzerverwaltung | DEF-016 | Benutzer | `be/services/user_service.py`, `be/api/routes/auth.py` | `components/settings/UserManagement.tsx` | USR-01..06, E2E-06 |
| US-21 Eigenes Passwort | Team 09.12. | Benutzer | `user_service.py` | `components/settings/OwnAccount.tsx` | USR-07, E2E-07 |
| US-22 Firmendaten | Idee | Einstellungen | `be/services/company_service.py`, `be/api/routes/settings.py` | `fe/app/dashboard/einstellungen/page.tsx` | CT-SET-01..06 |
| US-23 Statistik | Team 09.12. | Auswertung | `be/services/analytics_service.py` | `fe/app/dashboard/statistik/page.tsx`, `components/charts/BarCharts.tsx` | AN-01..06, E2E-05 |
| US-24 CSV-Export | Team 09.12. | Export | `be/services/export_service.py`, `be/api/routes/export.py` | `components/ExportButton.tsx` | EXP-01..04, E2E-08 |
| US-25 Webseite | Team | Webseite | `be/api/routes/public.py` | `fe/app/(site)/*`, `components/site/*` | FE-CT-WEB-01..11, CT-PUB-01..04, E2E-01 |
| US-26 Direktbuchung Routineleistungen | Team 10.12. | Terminanfragen, Einstellungen, Tool | `be/services/routine_services.py`, `appointment_service.py` (`auto_confirm_routine`, `rebook_routine`), `be/voice/tools.py`, `be/models/company.py` (`auto_confirm_services`) | `fe/app/dashboard/einstellungen/page.tsx` | AT-11..14, AT-16, UT-RTN-01..04, CT-SET-06, E2E-13 |
| US-27 Reifengrößen | Team 10.12. | Wissensbasis | `be/seed_knowledge_tires.py`, `knowledge_service.py` | Webseite (FAQ) | AT-15, AT-15b, CT-PUB-02 |
| US-34 Ölmengen | Team 12.12. | Wissensbasis | `be/seed_knowledge_oil.py`, `knowledge_service.py` (beste Modellgruppe, „C-Klasse“) | Webseite (FAQ) | AT-17, AT-17b, UT-KB-22..24, CT-PUB-02 |
| US-35 Ratgeberfragen | Team 12.12. | Wissensbasis | `be/seed_knowledge_advice.py`, `knowledge_service.py` (nur ein Modell-Eintrag, keiner bei Gleichstand) | Webseite (FAQ, Leistungsseiten HU, Reifen, Unfall, Inspektion) | AT-18..23, UT-KB-25, CT-PUB-02 |
| US-36 Zahnriemen und Motorabfrage | Team 12.12. | Wissensbasis, Leitfaden des Bots | `be/seed_knowledge_timing.py`, `knowledge_service.py` (Gruppe „Zahnriemen …“), `voice-agent/prompts/rufbot_system_prompt.md` | Webseite (FAQ) | AT-24..26, CT-PUB-02 |
| US-28 Tagesfilter | Team 10.12. | Listen | `appointment_service.list_appointments`, `callback_service.list_callbacks`, `conversation_service.list_conversations` (`day`), `be/core/time.py` (`day_bounds`) | `components/lists/DayFilter.tsx`, Seiten `termine`, `rueckrufe`, `gespraeche` | CT-DAY-01, E2E-14 |
| US-29 Erledigte löschen | Team 10.12. | Listen | `delete_finished` in den drei Services, Routen `…/delete-finished` | `components/lists/DeleteButtons.tsx`, `app/dashboard/termine/page.tsx` | CT-DEL-01/02, E2E-14, E2E-16 |
| US-30 Erledigt abhaken | Team 10.12. | Kalender, Tagesplan, Zustandsautomat | `be/schemas/calendar.py` (`appointment_status`), `appointment_service.change_status` | `components/calendar/CalendarView.tsx`, `fe/app/dashboard/tagesplan/page.tsx` | CT-CAL-03, E2E-15 |
| US-31 Dunkelmodus | Team 10.12. | Webseite, Dashboard, Login | – (nur Frontend) | `fe/lib/theme.ts`, `components/theme/ThemeToggle.tsx`, `fe/app/globals.css` (`.app-theme`), `fe/app/layout.tsx`, `components/site/SiteShell.tsx` | FE-CT-THEME-01..03 |
| US-32 Kundenübersicht, Kundennummer | Team 10.12. | Dashboard „Kunden“, Listen, Suche, Kundenhistorie | `GET /api/customers/overview`; `customer_number` in Termin/Rückruf/Gespräch | `be/app/models/customer.py`, `customer_sync.py`, `services/customer_service.py`, `fe/app/dashboard/kunden/page.tsx` | CT-CUST-01..05, FE-CT-CUST-01..02 |
| US-33 Gesprächsauswertung, KI-Qualität | Team 10.12. | Dashboard „KI-Qualität“, Gesprächsansicht | `GET /api/quality`; `quality` in `GET /api/conversations/{id}` | `be/app/models/tool_call.py`, `voice/tools.py` (`_record_call`), `services/quality_service.py`, `fe/app/dashboard/qualitaet/page.tsx`, `components/quality/QualityChecks.tsx` | CT-QA-01..04, FE-CT-QA-01..03 |
| US-37 Markierungen | Team 12.12. | Listen, Seitenleiste, Sammelseite „Markierungen“ | `marker` in `PATCH` und als Filter in `GET /api/conversations`, `/api/appointments`, `/api/callbacks`; `marker_counts` in `GET /api/dashboard/stats` | Migration `a9c4e2f7b1d3`, `dashboard_service.marker_counts`, `fe/components/lists/Markers.tsx`, `fe/app/dashboard/markierungen/page.tsx`, `layout.tsx` | CT-MARK-01..04, FE-CT-MARK-01..03, FE-UT-LBL-04 |
| US-38 Gespräch automatisch erledigt | Team-Test 12.12. | Gespräche, Terminanfragen, Rückrufe, Statusseite | `status` in `GET /api/conversations` (keine neue Schnittstelle) | `be/app/models/conversation_sync.py` (ADR-17) | AT-27, AT-28, CT-CSYNC-01..04 |
| US-39 Eigene Leistungen für die Direktbuchung | Team 13.12. | Einstellungen, Tool | `custom_routine_services` in `GET/PUT /api/settings/company`; `be/services/routine_services.py` | `fe/components/settings/DirectBookingServices.tsx` | AT-29, CT-SET-07, UT-RTN-05/06, FE-CT-DB-01..03 |
| US-40 Wissenslücken schließen, Synonyme | Team 13.12. | KI-Qualität, Wissensbasis, Tool `search_knowledge` | `answered_now` in `GET /api/quality`; `be/services/knowledge_synonyms.py`, `knowledge_service.py` | `fe/components/quality/AddKeywordDialog.tsx`, `wissensbasis/page.tsx` (`?neu=`) | CT-QA-05, UT-KB-26..28, FE-CT-QA-04/05, FE-CT-KB-01 |
| US-41 Erledigt nur durch Admin zurücknehmbar, Seite „Aktivitäten“ | Team 13.12. | Rückrufwünsche, Aktivitäten (Admin) | `callback_service.update_callback(may_reopen)`, `GET /api/activity` (`AdminUser`), `activity_service.overview` | `fe/app/dashboard/rueckrufe/page.tsx`, `fe/app/dashboard/aktivitaeten/page.tsx` | ACT-06..08, CT-CSYNC-01, FE-CT-ACT-01..04 |
| US-42 Hörfehler und Fachbegriffe | Team 13.12. | Tool `search_knowledge`, Spracherkennung | `knowledge_service` (Ähnlichkeitsregel), `voice-agent/build_agent_config.py` (`ASR_KEYWORDS`), `sync_prompt.py` | – | UT-KB-29..31, UT-AGENT-02 |
| US-43 Bot markiert dringende Anrufe | Team 13.12. | Tools `create_appointment_request`, `create_callback_request`, `save_conversation_summary` (`urgency`) | `services/urgency.py`, `voice/tools.py` (`_apply_marker`) | Markierungen, Aktivitäten (unverändert) | UT-URG-01..03, CT-TOOL-URG-01..03, UT-AGENT-01 |
| US-44 Termindauer je Leistung | Team 15.12. | Tools `check_availability` (`service_type`), `create_appointment_request`, `reschedule_appointment_request` | `services/service_durations.py`, `calendar_service.free_slots`, `appointment_service._reserve_slot`, `GET /api/calendar/availability` | Terminanfragen: Zeitfenster vorschlagen | UT-DUR-01..03, CT-TOOL-DUR-01/02 |
| NFR-01 Transparenz | SH-4 | Webseite, Prompt | Systemprompt „Transparenz“ | `components/site/CallWidget.tsx` | E2E-01, FE-CT-WEB-* |
| NFR-02 Verlässlichkeit | Team | Tools, Zustandsautomat, Routineregeln | `be/voice/tools.py`, `appointment_service.py`, `routine_services.py` | – | AT-03, AT-06, AT-12, AT-13, UT-RTN-03/04, CT-APPT-02 |
| NFR-03 Datenschutz | SH-4 | Löschfrist, Statusseite | `be/services/retention_service.py`, `be/api/routes/public.py` | `fe/lib/privacy.ts` | RET-01..03, CT-STATUS-01, CT-VOICE-06, EXP-03 |
| NFR-04 Sicherheit | SH-1/4 | Querschnitt | `be/core/security.py`, `be/api/deps.py`, `be/main.py` | `fe/lib/api.ts` | CT-AUTH-01..06, SEC-01/02, CT-SET-04, CT-VOICE-04 |
| NFR-05 Missbrauch | SH-1 | Rate-Limit | `be/core/rate_limit.py` | – | CT-VOICE-05, CT-STATUS-03, UT-RL-01 |
| NFR-06 Bedienbarkeit | SH-2 | Layout | – | `fe/app/dashboard/layout.tsx`, `fe/lib/api.ts` | E2E-09, FE-UT-API-01..03 |
| NFR-07 Kosten/Verfügbarkeit | SH-6 | Provider | `be/voice/providers.py`, `be/notifications/providers.py` | – | CT-VOICE-03, CT-NOTIF-03 |
| NFR-08 Wartbarkeit | SH-5/6 | – | ruff-Konfiguration `backend/pyproject.toml` | ESLint, Prettier | CI-Workflow |
| NFR-09 Austauschbarkeit | SH-6 | Provider | `get_voice_provider`, `get_email_provider` | – | CT-VOICE-01, CT-NOTIF-07 |

**Abdeckung:** Alle 44 User Stories und alle 10 NFR sind durch mindestens einen automatisierten Test
abgesichert. NFR-10 (Antwortzeit) misst PERF-01.

## 2. Vorgaben des Professors → Nachweis

| PR | Kurz | Nachweis im Repository | Stand |
|---|---|---|---|
| PR-01..04 | Anforderungen, Detail, Rationale, mehrere Formen | [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md): 44 User Stories, 10 NFR, Use-Case-Diagramm, Use-Case-Beschreibungen, Gesprächsszenarien, Zustandsdiagramm | erfüllt |
| PR-05 | Kundenfeedback | `docs/feedback/FEEDBACK_LOG.md` (Vorlage) | **Team** |
| PR-06, PR-11 | Traceability | dieses Dokument | erfüllt (Herkunft je Anforderung angegeben) |
| PR-07..10 | Architektur, Entwurf, Begründung, Prinzipien | [ARCHITECTURE.md](../architecture/ARCHITECTURE.md), [DECISIONS.md](../architecture/DECISIONS.md) | erfüllt |
| PR-12 | Implementierung passt zur Architektur | Ordner `backend/app/{api,services,models,voice,notifications}` entsprechen ARCHITECTURE §3 | erfüllt |
| PR-13, PR-14 | Codedoku, Coding-Standards | Docstrings, [CODING_GUIDELINES.md](../CODING_GUIDELINES.md), ruff/ESLint/Prettier in CI | erfüllt |
| PR-15, PR-16 | Testebenen, wiederholbar, Orakel | [TESTING.md](../testing/TESTING.md) | erfüllt |
| PR-17 | Review-Guidelines | [REVIEW_GUIDELINES.md](../testing/REVIEW_GUIDELINES.md), [REVIEW_LOG.md](../testing/REVIEW_LOG.md) | teilweise (Richtlinien und Checklisten vorhanden) |
| PR-18 | Ergebnisse dokumentiert | TESTING.md §3, [DEFECT_LOG.md](../testing/DEFECT_LOG.md), [MANUAL_TEST_LOG.md](../testing/MANUAL_TEST_LOG.md) | erfüllt |
| PR-19 | Defekte als Tickets | DEFECT_LOG.md (24 Einträge mit Ursache und Nachtest) | erfüllt |
| PR-20..28, PR-34 | Management | [MANAGEMENT.md](../management/MANAGEMENT.md), [PROJECT_STATISTICS.md](../management/PROJECT_STATISTICS.md) | **Team** (Rollen, Board, Commits, Reflexion) |
| PR-29 | Nutzertests | FEEDBACK_LOG.md (FB-05, FB-06); Leitfaden [USER_TESTS.md](../testing/USER_TESTS.md) | erfüllt |
| PR-30 | Online lauffähig | https://ki-rufbot.vercel.app, [DEPLOYMENT.md](../DEPLOYMENT.md) | erfüllt |
| PR-31..33 | Abgabe, Dateinamen, Autorenanteile | Kopfzeilen „Autorinnen/Autoren“ in allen Dokumenten | **Team** (PDF-Export, Anteile) |
