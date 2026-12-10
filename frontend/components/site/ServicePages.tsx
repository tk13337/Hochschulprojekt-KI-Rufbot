"use client";

/** Leistungsübersicht und Detailseite je Leistung (Inhalte aus der Wissensbasis, siehe lib/services.ts). */

import Link from "next/link";

import { IconCheck, IconClock, IconDoc, IconEuro, ServiceIllustration } from "@/components/site/illustrations";
import {
  CallButton,
  Container,
  CtaBand,
  PageHero,
  PageLoading,
  SectionTitle,
  ServiceCard,
} from "@/components/site/SiteSections";
import { OpeningHoursTable, useSite } from "@/components/site/SiteShell";
import { findServiceDefinition, unassignedEntries } from "@/lib/services";

function IllustrationPanel({
  kind,
  label,
}: {
  kind: Parameters<typeof ServiceIllustration>[0]["kind"];
  label: string;
}) {
  return (
    <div className="mx-auto max-w-sm rounded-3xl bg-white p-6 shadow-2xl shadow-black/20">
      <ServiceIllustration kind={kind} label={label} className="h-auto w-full" />
    </div>
  );
}

/** Übersicht aller Leistungen aus Katalog und Wissensbasis. */
export function ServicesOverview() {
  const site = useSite();
  return (
    <>
      <PageHero
        eyebrow="Leistungen"
        title="Was wir für Ihr Fahrzeug tun"
        intro="Freie Meisterwerkstatt für alle Marken. Wählen Sie eine Leistung für Ablauf, Dauer und Preise."
        aside={<IllustrationPanel kind="allgemein" label="Illustration Werkzeug" />}
      />
      {!site ? (
        <PageLoading />
      ) : (
        <>
          <section className="py-16">
            <Container>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {site.services.map((s) => (
                  <ServiceCard key={s.slug} service={s} />
                ))}
              </div>
              {(() => {
                const others = unassignedEntries(site.knowledge, site.services, ["leistungen"]);
                if (others.length === 0) return null;
                return (
                  <div className="mt-14">
                    <h2 className="font-display text-2xl font-bold text-navy-900">Weitere Leistungen</h2>
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {others.map((e) => (
                        <article key={e.id} className="rounded-2xl border border-navy-100 p-6">
                          <h3 className="font-display text-lg font-bold text-navy-900">{e.title}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-navy-700">{e.content}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </Container>
          </section>
          <PriceOverview />
          <CtaBand
            title="Ihre Leistung ist nicht dabei?"
            text="Fragen Sie unseren KI-Assistenten – oder lassen Sie sich von einem Mitarbeiter zurückrufen."
          />
        </>
      )}
    </>
  );
}

function PriceOverview() {
  const site = useSite();
  if (!site) return null;
  const rows = [
    ...site.services
      .filter((s) => s.prices.length)
      .map((s) => ({
        key: s.slug,
        name: s.name,
        href: `/leistungen/${s.slug}`,
        text: s.prices.map((p) => p.content).join(" "),
      })),
    ...unassignedEntries(site.knowledge, site.services, ["preise"]).map((e) => ({
      key: `p${e.id}`,
      name: e.title.replace(/^Preis\s+/, ""),
      href: null,
      text: e.content,
    })),
  ];
  if (rows.length === 0) return null;
  return (
    <section id="preise" className="scroll-mt-24 bg-navy-50 py-16">
      <Container>
        <SectionTitle
          eyebrow="Preise"
          title="Transparente Preise"
          intro="Der genaue Preis hängt von Ihrem Fahrzeug ab. Einen Kostenvoranschlag erstellen wir kostenlos."
        />
        <ul className="divide-y divide-navy-100 overflow-hidden rounded-2xl border border-navy-100 bg-white">
          {rows.map((r) => (
            <li key={r.key} className="grid gap-1 px-6 py-5 sm:grid-cols-3 sm:gap-6">
              {r.href ? (
                <Link href={r.href} className="font-display font-semibold text-navy-900 hover:text-bordeaux-700">
                  {r.name}
                </Link>
              ) : (
                <span className="font-display font-semibold text-navy-900">{r.name}</span>
              )}
              <span className="text-navy-800 sm:col-span-2">{r.text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-navy-700">
          Richtpreise – den genauen Preis erhalten Sie vorab im kostenlosen Kostenvoranschlag.
        </p>
      </Container>
    </section>
  );
}

function sectionIcon(heading: string) {
  const h = heading.toLowerCase();
  if (h.includes("dauer")) return IconClock;
  if (h.includes("mitbringen")) return IconDoc;
  return IconCheck;
}

/** Detailansicht einer Leistung mit Preis und Beschreibung aus der Wissensbasis. */
export function ServiceDetail({ slug }: { slug: string }) {
  const site = useSite();
  const def = findServiceDefinition(slug);
  const service = site?.services.find((s) => s.slug === slug);
  if (!def) return null; // Seite ruft vorher notFound() auf

  return (
    <>
      <PageHero
        breadcrumb={[
          { href: "/", label: "Start" },
          { href: "/leistungen", label: "Leistungen" },
        ]}
        eyebrow="Leistung"
        title={def.name}
        intro={service?.teaser}
        aside={<IllustrationPanel kind={def.kind} label={`Illustration ${def.name}`} />}
      />
      {!site ? (
        <PageLoading />
      ) : !service ? (
        <Container className="py-20">
          <p className="text-lg text-navy-800">Diese Leistung bieten wir derzeit nicht an.</p>
          <Link href="/leistungen" className="mt-4 inline-block font-semibold text-bordeaux-700 hover:underline">
            Zur Leistungsübersicht
          </Link>
        </Container>
      ) : (
        <>
          <section className="py-16">
            <Container className="grid gap-10 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {service.description && (
                  <article>
                    <h2 className="font-display text-2xl font-bold text-navy-900">Leistungsumfang</h2>
                    <p className="mt-3 text-lg leading-relaxed text-navy-800">{service.description.content}</p>
                  </article>
                )}
                {service.sections.map((sec) => {
                  const Icon = sectionIcon(sec.heading);
                  return (
                    <article key={sec.id} className="flex gap-5 rounded-2xl border border-navy-100 p-6">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-900">
                        <Icon className="h-6 w-6" />
                      </span>
                      <div>
                        <h2 className="font-display text-lg font-bold text-navy-900">{sec.heading}</h2>
                        <p className="mt-2 leading-relaxed text-navy-800">{sec.content}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
              <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
                <div className="brand-surface brand-deep rounded-2xl bg-navy-900 p-7 text-white shadow-xl">
                  <p className="flex items-center gap-2 font-display text-lg font-bold">
                    <IconEuro className="h-5 w-5 text-bordeaux-100" /> Preise
                  </p>
                  {service.prices.length ? (
                    service.prices.map((p) => (
                      <p key={p.id} className="mt-3 leading-relaxed text-navy-100">
                        {p.content}
                      </p>
                    ))
                  ) : (
                    <p className="mt-3 text-navy-100">Preis nach Aufwand – Kostenvoranschlag kostenlos.</p>
                  )}
                  <div className="mt-6">
                    <CallButton>Termin anfragen</CallButton>
                  </div>
                  <p className="mt-3 text-xs text-navy-100">
                    Unser KI-Assistent nimmt Ihren Terminwunsch rund um die Uhr auf.
                  </p>
                </div>
                <div className="rounded-2xl border border-navy-100 p-7">
                  <p className="font-display font-bold text-navy-900">Öffnungszeiten</p>
                  <div className="mt-3">
                    <OpeningHoursTable hours={site.company.opening_hours} />
                  </div>
                </div>
              </aside>
            </Container>
          </section>
          <section className="bg-navy-50 py-16">
            <Container>
              <SectionTitle eyebrow="Mehr entdecken" title="Weitere Leistungen" />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {site.services
                  .filter((s) => s.slug !== slug)
                  .slice(0, 3)
                  .map((s) => (
                    <ServiceCard key={s.slug} service={s} />
                  ))}
              </div>
            </Container>
          </section>
          <CtaBand
            title={`${def.name}: Termin gewünscht?`}
            text="Rufen Sie unseren KI-Assistenten an – er nimmt Ihren Terminwunsch sofort auf."
          />
        </>
      )}
    </>
  );
}
