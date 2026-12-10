"""PERF: Antwortzeit der Bot-Tools (NFR-10).

Gespräche wirken unnatürlich, wenn die KI auf Daten warten muss. NFR-10 verlangt deshalb, dass jeder
Tool-Aufruf in unter 1 s beantwortet wird. Gemessen wird der komplette HTTP-Aufruf durch das Backend
(Routing, Rechteprüfung, Fachlogik, Datenbank) – genau der Teil, den unser System beeinflusst. Die
Laufzeit der Sprach-KI selbst und des Netzwerks liegt außerhalb und wird nicht gemessen.
"""

import time

from tests.conftest import future_slot

LIMIT_SECONDS = 1.0


def timed(client, headers, tool_name: str, /, **args) -> tuple[float, dict]:
    start = time.perf_counter()
    res = client.post(f"/api/voice/tools/{tool_name}", json=args, headers=headers)
    elapsed = time.perf_counter() - start
    assert res.status_code == 200, res.text
    return elapsed, res.json()


def test_perf01_every_tool_answers_within_one_second(client, voice_session) -> None:
    """PERF-01: Ein komplettes Gespräch mit allen sechs Tools; jeder Aufruf dauert unter 1 s."""
    _, h = voice_session
    day = future_slot().date()
    times: dict[str, float] = {}

    times["search_knowledge"], res = timed(client, h, "search_knowledge", query="Was kostet ein Reifenwechsel?")
    assert res["found"] is True
    times["check_availability"], res = timed(client, h, "check_availability", date_from=day.isoformat(), days=7)
    slots = res["slots"]
    times["create_appointment_request"], res = timed(
        client,
        h,
        "create_appointment_request",
        customer_name="Erika Muster",
        customer_phone="0461 987654",
        service_type="Inspektion",
        requested_start=slots[0]["start"],
    )
    reference = res["reference_code"]
    times["reschedule_appointment_request"], _ = timed(
        client, h, "reschedule_appointment_request", reference_code=reference, requested_start=slots[1]["start"]
    )
    times["create_callback_request"], _ = timed(
        client, h, "create_callback_request", name="Erika Muster", phone="0461 987654", reason="Frage zur Rechnung"
    )
    times["save_conversation_summary"], _ = timed(
        client,
        h,
        "save_conversation_summary",
        category="terminwunsch",
        concern="Inspektion",
        summary="Inspektion angefragt und verschoben; Rückruf zur Rechnung erbeten.",
        resolved=False,
    )

    slow = {name: round(t, 3) for name, t in times.items() if t >= LIMIT_SECONDS}
    assert not slow, f"Tool-Aufrufe über {LIMIT_SECONDS} s: {slow}"
    assert len(times) == 6
