"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError, apiFetch } from "@/lib/api";

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => Promise<void>;
}

/** Standard-Intervall für automatisch aktualisierte Listen (Millisekunden). */
export const LIVE_REFRESH_MS = 30_000;

/**
 * Lädt Daten von einem GET-Endpunkt und stellt Lade-/Fehlerzustand bereit.
 * `path = null` lädt nichts (z. B. solange eine Auswahl fehlt).
 * Mit `refreshMs` wird regelmäßig im Hintergrund neu geladen – nur solange der Tab sichtbar ist,
 * und sofort, wenn man zum Tab zurückkehrt.
 */
export function useApi<T>(path: string | null, options: { refreshMs?: number } = {}): ApiState<T> {
  const { refreshMs } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(path !== null);

  const fetchData = useCallback(async () => {
    if (path === null) return;
    try {
      const result = await apiFetch<T>(path);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    let cancelled = false;
    if (path === null) return;
    apiFetch<T>(path)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Unbekannter Fehler");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  useEffect(() => {
    if (path === null || !refreshMs) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void fetchData();
    };
    const timer = window.setInterval(refresh, refreshMs);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [path, refreshMs, fetchData]);

  return { data, error, loading, reload: fetchData };
}
