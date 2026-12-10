"use client";

/**
 * Kundenübersicht (US-32): alle Kunden mit Kundennummer, Kontakten, offenen Vorgängen und nächstem
 * Termin. Kennzahlen oben dienen zugleich als Filter; Suche nach Nummer, Name, Telefon oder E-Mail.
 * Ein Klick auf einen Kunden öffnet seine Kundenhistorie.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentType, type SVGProps, useEffect, useState } from "react";

import { CustomerNumber } from "@/components/search/CustomerNumber";
import { Alert, Card, EmptyState, Loading, PageHeader, Table, inputClass } from "@/components/ui";
import {
  IconCalendar,
  IconChat,
  IconClock,
  IconInbox,
  IconPhoneBack,
  IconSearch,
  IconTrend,
  IconUsers,
} from "@/components/ui/icons";
import { LIVE_REFRESH_MS, useApi } from "@/hooks/useApi";
import { query } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { customerHref } from "@/lib/links";
import type { CustomerFilter, CustomerOverview, CustomerSort, CustomerSummary } from "@/lib/types";

const SORTS: Record<CustomerSort, string> = {
  letzter_kontakt: "Letzter Kontakt",
  name: "Name (A–Z)",
  nummer: "Kundennummer",
  kontakte: "Meiste Kontakte",
};

const EMPTY_TEXT: Record<CustomerFilter, string> = {
  alle: "Noch keine Kunden. Kunden entstehen automatisch beim ersten Gespräch, Termin oder Rückruf.",
  offen: "Kein Kunde hat gerade offene Vorgänge.",
  stamm: "Noch keine Stammkunden (mindestens zwei Kontakte).",
  neu: "Keine Neukunden in den letzten 30 Tagen.",
};

function FilterTile({
  label,
  value,
  hint,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  value: number | undefined;
  hint: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group h-full rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        active ? "border-bordeaux-600 bg-white ring-2 ring-bordeaux-600/30" : "border-navy-100 bg-white"
      }`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-navy-700">{label}</span>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            active ? "bg-bordeaux-50 text-bordeaux-700" : "bg-navy-50 text-navy-800"
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </span>
      <span className="mt-3 block font-display text-4xl font-extrabold tracking-tight text-navy-900">
        {value ?? "–"}
      </span>
      <span className="mt-1 block text-xs text-navy-700">{hint}</span>
    </button>
  );
}

function Counts({ c }: { c: CustomerSummary }) {
  const items = [
    { icon: IconChat, value: c.conversations, label: "Gespräche" },
    { icon: IconInbox, value: c.appointments, label: "Terminanfragen" },
    { icon: IconPhoneBack, value: c.callbacks, label: "Rückrufwünsche" },
  ];
  return (
    <span className="flex items-center gap-3 whitespace-nowrap">
      {items.map(({ icon: Icon, value, label }) => (
        <span
          key={label}
          className={`inline-flex items-center gap-1 ${value ? "text-navy-900" : "text-navy-700/60"}`}
          title={label}
          aria-label={`${value} ${label}`}
        >
          <Icon className="h-4 w-4" />
          {value}
        </span>
      ))}
    </span>
  );
}

/** Seite „Kunden“ (Aufbau siehe Kopfkommentar). */
export default function CustomersPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<CustomerFilter>("alle");
  const [sort, setSort] = useState<CustomerSort>("letzter_kontakt");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");

  // Suche erst nach einer kurzen Tipp-Pause abschicken
  useEffect(() => {
    const t = window.setTimeout(() => setQ(text.trim()), 250);
    return () => window.clearTimeout(t);
  }, [text]);

  const data = useApi<CustomerOverview>(`/api/customers/overview${query({ q, filter, sort })}`, {
    refreshMs: LIVE_REFRESH_MS,
  });
  const toggle = (f: CustomerFilter) => setFilter((cur) => (cur === f ? "alle" : f));
  const rows = data.data?.customers ?? [];

  return (
    <>
      <PageHeader
        title="Kunden"
        description="Alle Kunden mit Kundennummer. Ein Kunde entsteht automatisch beim ersten Kontakt mit seiner Telefonnummer."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FilterTile
          label="Kunden gesamt"
          value={data.data?.total}
          hint="alle Telefonnummern mit Kontakt"
          icon={IconUsers}
          active={filter === "alle"}
          onClick={() => setFilter("alle")}
        />
        <FilterTile
          label="Mit offenen Vorgängen"
          value={data.data?.with_open}
          hint="offene Terminanfrage oder Rückruf"
          icon={IconClock}
          active={filter === "offen"}
          onClick={() => toggle("offen")}
        />
        <FilterTile
          label="Stammkunden"
          value={data.data?.regulars}
          hint="mindestens zwei Kontakte"
          icon={IconTrend}
          active={filter === "stamm"}
          onClick={() => toggle("stamm")}
        />
        <FilterTile
          label="Neukunden"
          value={data.data?.new_customers}
          hint="erster Kontakt in den letzten 30 Tagen"
          icon={IconCalendar}
          active={filter === "neu"}
          onClick={() => toggle("neu")}
        />
      </div>

      <Card>
        <div className="mb-5 flex flex-wrap items-end gap-3">
          <label className="relative min-w-64 flex-1">
            <span className="sr-only">Kunden durchsuchen</span>
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700" />
            <input
              type="search"
              className={`${inputClass} pl-10`}
              placeholder="Kundennummer, Name, Telefon oder E-Mail …"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-navy-800">
            Sortieren nach
            <select
              className={`${inputClass} w-auto`}
              value={sort}
              onChange={(e) => setSort(e.target.value as CustomerSort)}
            >
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {data.error && <Alert>{data.error}</Alert>}
        {data.loading && !data.data && <Loading />}
        {data.data && rows.length === 0 && (
          <EmptyState>{q ? `Kein Kunde passt zu „${q}“.` : EMPTY_TEXT[filter]}</EmptyState>
        )}
        {rows.length > 0 && (
          <>
            <p className="mb-3 text-sm text-navy-700" role="status">
              {rows.length} {rows.length === 1 ? "Kunde" : "Kunden"}
              {filter !== "alle" || q ? ` von ${data.data?.total}` : ""}
            </p>
            <Table
              head={["Kunden-Nr.", "Kunde", "Kontakte", "Offen", "Nächster Termin", "Letzter Kontakt", "Kunde seit"]}
            >
              {rows.map((c) => (
                <tr
                  key={c.number}
                  className="cursor-pointer align-top hover:bg-navy-50"
                  onClick={() => router.push(customerHref(c.phone))}
                >
                  <td className="whitespace-nowrap px-3 py-3">
                    <CustomerNumber value={c.number} />
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={customerHref(c.phone)}
                      className="font-semibold text-navy-950 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {c.name}
                    </Link>
                    <div className="text-xs text-navy-700">{c.phone}</div>
                    {c.email && <div className="break-all text-xs text-navy-700">{c.email}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <Counts c={c} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {c.open_items > 0 ? (
                      <span className="inline-flex rounded-full bg-bordeaux-50 px-2.5 py-0.5 text-xs font-semibold text-bordeaux-700">
                        {c.open_items} offen
                      </span>
                    ) : (
                      <span className="text-xs text-navy-700">–</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {c.next_appointment ? formatDateTime(c.next_appointment) : "–"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{formatDateTime(c.last_contact)}</td>
                  <td className="whitespace-nowrap px-3 py-3">{formatDate(c.first_contact)}</td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </Card>
    </>
  );
}
