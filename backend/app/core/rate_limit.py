"""Einfache In-Memory-Begrenzung (pro Prozess) für öffentliche, kostenverursachende Endpunkte.

Für den MVP ausreichend; im Produktivbetrieb mit mehreren Instanzen durch eine
gemeinsame Lösung (z. B. Redis oder Reverse-Proxy) ersetzen.
"""

import time
from collections import defaultdict, deque
from threading import Lock


class RateLimiter:
    """Einfache Bremse im Arbeitsspeicher: höchstens ``max_calls`` Aufrufe je Schlüssel im Zeitfenster."""

    def __init__(self, max_calls: int, window_seconds: int):
        """Legt Höchstzahl und Zeitfenster (in Sekunden) fest; Zähler je Schlüssel, z. B. je IP."""
        self.max_calls = max_calls
        self.window = window_seconds
        self._calls: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, key: str, now: float | None = None) -> bool:
        """True, wenn der Aufruf erlaubt ist (und zählt ihn)."""
        now = time.monotonic() if now is None else now
        with self._lock:
            calls = self._calls[key]
            while calls and now - calls[0] >= self.window:
                calls.popleft()
            if len(calls) >= self.max_calls:
                return False
            calls.append(now)
            return True

    def reset(self) -> None:
        """Vergisst alle gezählten Aufrufe (für Tests)."""
        with self._lock:
            self._calls.clear()


def client_ip(request) -> str:
    """IP des Aufrufers (hinter Vercel steht sie im ersten Eintrag von X-Forwarded-For)."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else ""
