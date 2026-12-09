"use client";

/**
 * Suche in der Kopfzeile des Dashboards: Kunden, Telefonnummern, Vorgangsnummern,
 * Leistungen und Gesprächszusammenfassungen.
 *
 * - Tastatur: Strg+K oder „/“ fokussiert das Feld, Pfeiltasten wählen, Enter öffnet, Esc schließt.
 * - Anfragen werden 250 ms nach der letzten Eingabe gestellt (nicht bei jedem Tastendruck).
 */

import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { HitBadge } from "@/components/search/HitBadge";
import {
  IconChat,
  IconInbox,
  IconPhoneBack,
  IconSearch,
  IconUser,
} from "@/components/ui/icons";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { KIND_LABELS, customerHref, hitHref } from "@/lib/links";
import type { SearchHitKind, SearchResult } from "@/lib/types";

const KIND_ICONS: Record<SearchHitKind, typeof IconChat> = {
  appointment: IconInbox,
  callback: IconPhoneBack,
  conversation: IconChat,
};

export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // Tastenkürzel zum Fokussieren
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      const typing =
        e.target instanceof HTMLElement &&
        e.target.closest("input, textarea, select, [contenteditable]");
      if (
        (e.key === "k" && (e.ctrlKey || e.metaKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Suche mit kurzer Verzögerung
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      apiFetch<SearchResult>(`/api/search?q=${encodeURIComponent(term)}`)
        .then((r) => {
          if (cancelled) return;
          setResult(r);
          setError(null);
          setActive(0);
        })
        .catch((err: unknown) => {
          if (!cancelled)
            setError(
              err instanceof ApiError ? err.message : "Suche fehlgeschlagen.",
            );
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q]);

  const showResults =
    open &&
    q.trim().length >= 2 &&
    result !== null &&
    result.query === q.trim();
  const links = showResults
    ? [
        ...result.customers.map((c) => customerHref(c.phone)),
        ...result.hits.map((h) => hitHref(h.kind, h.id)),
      ]
    : [];

  function go(href: string) {
    setOpen(false);
    setQ("");
    setResult(null);
    inputRef.current?.blur();
    router.push(href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === "ArrowDown" && links.length) {
      e.preventDefault();
      setActive((i) => (i + 1) % links.length);
    } else if (e.key === "ArrowUp" && links.length) {
      e.preventDefault();
      setActive((i) => (i - 1 + links.length) % links.length);
    } else if (e.key === "Enter" && links[active]) {
      e.preventDefault();
      go(links[active]);
    }
  }

  const itemClass = (i: number) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
      i === active ? "bg-navy-50" : "hover:bg-navy-50"
    }`;

  return (
    <div className="relative w-full max-w-md">
      <label htmlFor="global-search" className="sr-only">
        Suche nach Kunden, Telefonnummern oder Vorgangsnummern
      </label>
      <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700/60" />
      <input
        ref={inputRef}
        id="global-search"
        type="search"
        autoComplete="off"
        role="combobox"
        aria-expanded={showResults}
        aria-controls="global-search-results"
        placeholder="Kunde, Telefon, Vorgangsnummer …"
        className="w-full rounded-xl border border-navy-100 bg-navy-50/60 py-2 pl-10 pr-14 text-sm text-navy-950 placeholder:text-navy-700/50 transition focus:border-navy-700 focus:bg-white focus:outline-none focus:ring-4 focus:ring-navy-700/10"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      <kbd className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${q ? "hidden" : "hidden md:block"} rounded-md border border-navy-100 bg-white px-1.5 py-0.5 text-[11px] font-medium text-navy-700`}>
        Strg K
      </kbd>

      {open && q.trim().length >= 2 && (
        <div
          id="global-search-results"
          role="listbox"
          aria-label="Suchergebnisse"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-navy-100 bg-white p-2 shadow-2xl shadow-navy-900/15 sm:min-w-[28rem]"
        >
          {error && <p className="px-3 py-2 text-sm text-red-700">{error}</p>}
          {!showResults && !error && (
            <p className="px-3 py-2 text-sm text-navy-700">Suche läuft …</p>
          )}
          {showResults && links.length === 0 && (
            <p className="px-3 py-2 text-sm text-navy-700">
              Keine Treffer für „{result.query}“.
            </p>
          )}
          {showResults && result.customers.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-navy-700/70">
                Kunden
              </p>
              {result.customers.map((c, i) => {
                return (
                  <button
                    key={c.phone}
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    className={itemClass(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(customerHref(c.phone))}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bordeaux-50 text-bordeaux-700">
                      <IconUser className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-navy-950">
                        {c.name}
                      </span>
                      <span className="block text-xs text-navy-700">
                        {c.phone} · {c.contacts}{" "}
                        {c.contacts === 1 ? "Kontakt" : "Kontakte"}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-bordeaux-700">
                      Kundenhistorie →
                    </span>
                  </button>
                );
              })}
            </>
          )}
          {showResults && result.hits.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-navy-700/70">
                Vorgänge
              </p>
              {result.hits.map((h, hi) => {
                const i = result.customers.length + hi;
                const Icon = KIND_ICONS[h.kind];
                return (
                  <button
                    key={`${h.kind}-${h.id}`}
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    className={itemClass(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(hitHref(h.kind, h.id))}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-navy-950">
                        {h.title}
                        {h.subtitle && (
                          <span className="font-normal text-navy-700">
                            {" "}
                            · {h.subtitle}
                          </span>
                        )}
                      </span>
                      <span className="block text-xs text-navy-700">
                        {KIND_LABELS[h.kind]} · {formatDateTime(h.timestamp)}
                      </span>
                    </span>
                    <HitBadge hit={h} />
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
