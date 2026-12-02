"""Einfache In-Memory-Begrenzung (pro Prozess) für öffentliche, kostenverursachende Endpunkte.

Für den MVP ausreichend; im Produktivbetrieb mit mehreren Instanzen durch eine
gemeinsame Lösung (z. B. Redis oder Reverse-Proxy) ersetzen.
"""

import time
from collections import defaultdict, deque
from threading import Lock


class RateLimiter:
    def __init__(self, max_calls: int, window_seconds: int):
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
        with self._lock:
            self._calls.clear()
