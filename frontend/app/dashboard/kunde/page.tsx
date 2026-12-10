"use client";

/**
 * Kundenhistorie: alle Gespräche, Terminanfragen und Rückrufe zu einer Telefonnummer
 * als Zeitleiste. Aufruf über die Suche oder einen Link `?phone=+49…`.
 */

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { CustomerNumber } from "@/components/search/CustomerNumber";
import { HitBadge } from "@/components/search/HitBadge";
import { Alert, Card, EmptyState, Loading, PageHeader } from "@/components/ui";
import { IconCalendar, IconChat, IconInbox, IconMail, IconPhone, IconPhoneBack, IconUser } from "@/components/ui/icons";
import { useApi } from "@/hooks/useApi";
import { formatDate, formatDateTime } from "@/lib/format";
import { KIND_LABELS, hitHref } from "@/lib/links";
import type { CustomerHistory, SearchHitKind } from "@/lib/types";

const KIND_STYLE: Record<SearchHitKind, { icon: typeof IconChat; ring: string }> = {
  appointment: { icon: IconInbox, ring: "bg-chart-100 text-chart-700" },
  callback: { icon: IconPhoneBack, ring: "bg-bordeaux-50 text-bordeaux-700" },
  conversation: { icon: IconChat, ring: "bg-navy-50 text-navy-800" },
};

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-white px-5 py-4 shadow-sm">
      <p className="text-sm text-navy-700">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold text-navy-900">{value}</p>
    </div>
  );
}

function History() {
  const phone = useSearchParams().get("phone");
  const { data, error, loading } = useApi<CustomerHistory>(
    phone ? `/api/customers?phone=${encodeURIComponent(phone)}` : null,
  );

  if (!phone) return <Alert>Es wurde keine Telefonnummer angegeben.</Alert>;
  if (loading) return <Loading />;
  if (error || !data) return <Alert>{error ?? "Keine Daten."}</Alert>;

  return (
    <>
      <PageHeader
        title={data.name}
        description={`Kundenhistorie${data.number ? ` · Kundennummer ${data.number}` : ""} – alle Kontakte zu dieser Telefonnummer.`}
        actions={
          <Link href="/dashboard/kunden" className="text-sm font-semibold text-bordeaux-700 hover:underline">
            ← Alle Kunden
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card title="Kontaktdaten">
          <ul className="space-y-3 text-sm">
            {data.number && (
              <li className="flex items-center gap-3">
                <IconUser className="h-5 w-5 text-navy-700" />
                <span className="text-navy-900">Kundennummer</span>
                <CustomerNumber value={data.number} />
              </li>
            )}
            <li className="flex items-center gap-3">
              <IconPhone className="h-5 w-5 text-navy-700" />
              <a href={`tel:${data.phone}`} className="font-medium text-navy-900 hover:underline">
                {data.phone}
              </a>
            </li>
            {data.email && (
              <li className="flex items-center gap-3">
                <IconMail className="h-5 w-5 text-navy-700" />
                <a href={`mailto:${data.email}`} className="break-all font-medium text-navy-900 hover:underline">
                  {data.email}
                </a>
              </li>
            )}
            <li className="flex items-center gap-3">
              <IconCalendar className="h-5 w-5 text-navy-700" />
              <span className="text-navy-900">Erster Kontakt am {formatDate(data.first_contact)}</span>
            </li>
          </ul>
        </Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:col-span-2">
          <Count label="Gespräche" value={data.conversations} />
          <Count label="Terminanfragen" value={data.appointments} />
          <Count label="Rückrufwünsche" value={data.callbacks} />
        </div>
      </div>

      <Card title="Verlauf" className="mt-6">
        {data.timeline.length === 0 ? (
          <EmptyState>Keine Kontakte.</EmptyState>
        ) : (
          <ol className="relative space-y-1 before:absolute before:bottom-4 before:left-[1.4rem] before:top-4 before:w-px before:bg-navy-100">
            {data.timeline.map((h) => {
              const style = KIND_STYLE[h.kind];
              const Icon = style.icon;
              return (
                <li key={`${h.kind}-${h.id}`}>
                  <Link
                    href={hitHref(h.kind, h.id)}
                    className="relative flex items-start gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-navy-50"
                  >
                    <span
                      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${style.ring}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-sm font-semibold text-navy-950">{KIND_LABELS[h.kind]}</span>
                        <span className="text-xs text-navy-700">{formatDateTime(h.timestamp)}</span>
                        <HitBadge hit={h} />
                      </span>
                      {h.subtitle && <span className="mt-1 block text-sm text-navy-800">{h.subtitle}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </>
  );
}

/** Seite „Kundenhistorie“ zu der Telefonnummer aus `?phone=`. */
export default function CustomerPage() {
  return (
    <Suspense fallback={<Loading />}>
      <History />
    </Suspense>
  );
}
