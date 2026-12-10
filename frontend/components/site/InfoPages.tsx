"use client";

/** Unterseiten Kontakt & Anfahrt, Häufige Fragen und Terminstatus. */

import { PhoneIcon } from "@/components/site/CallWidget";
import { IconCalendar, IconChat, IconCheck, IconMail, IconPin, MapIllustration } from "@/components/site/illustrations";
import { CallButton, Container, CtaBand, FaqList, PageHero, PageLoading } from "@/components/site/SiteSections";
import { OpeningHoursTable, useSite } from "@/components/site/SiteShell";
import { StatusCheck } from "@/components/site/StatusCheck";
import { unassignedEntries } from "@/lib/services";

/** Inhalt der Kontaktseite. */
export function ContactPage() {
  const site = useSite();
  return (
    <>
      <PageHero
        eyebrow="Kontakt & Anfahrt"
        title="So erreichen Sie uns"
        intro="Persönlich während der Öffnungszeiten – über unseren KI-Assistenten rund um die Uhr."
        aside={
          <div className="overflow-hidden rounded-3xl shadow-2xl shadow-black/20">
            <MapIllustration className="h-auto w-full" />
          </div>
        }
      />
      {!site ? (
        <PageLoading />
      ) : (
        <section className="py-16">
          <Container className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-navy-100 p-7">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                <IconPin className="h-5 w-5 text-bordeaux-700" /> Adresse
              </p>
              <p className="mt-3 text-navy-800">{site.company.address}</p>
              {site.knowledge
                .filter((e) => e.category === "kontakt" && e.title !== "Kontakt")
                .map((e) => (
                  <p key={e.id} className="mt-4 border-t border-navy-100 pt-4 text-sm leading-relaxed text-navy-800">
                    <span className="font-semibold text-navy-900">{e.title}: </span>
                    {e.content}
                  </p>
                ))}
            </div>
            <div className="rounded-2xl border border-navy-100 p-7">
              <p className="font-display text-lg font-bold text-navy-900">Telefon & E-Mail</p>
              <ul className="mt-4 space-y-3 text-navy-800">
                <li className="flex gap-3">
                  <PhoneIcon className="h-5 w-5 shrink-0 text-bordeaux-700" /> {site.company.phone}
                </li>
                <li className="flex gap-3">
                  <IconMail className="h-5 w-5 shrink-0 text-bordeaux-700" /> {site.company.email}
                </li>
              </ul>
              <p className="mt-5 text-sm text-navy-700">Am schnellsten erreichen Sie uns über den KI-Assistenten:</p>
              <div className="mt-3">
                <CallButton>Jetzt anrufen</CallButton>
              </div>
            </div>
            <div className="brand-surface brand-deep rounded-2xl bg-navy-900 p-7 text-white">
              <p className="font-display text-lg font-bold">Öffnungszeiten</p>
              <div className="mt-3">
                <OpeningHoursTable hours={site.company.opening_hours} dark />
              </div>
              <p className="mt-4 border-t border-navy-700 pt-4 text-sm text-navy-100">
                Außerhalb der Öffnungszeiten nimmt unser KI-Assistent Fragen, Terminwünsche und Rückrufbitten entgegen.
              </p>
            </div>
          </Container>
        </section>
      )}
    </>
  );
}

/** Inhalt der FAQ-Seite aus der Wissensbasis. */
export function FaqPage() {
  const site = useSite();
  return (
    <>
      <PageHero
        eyebrow="Häufige Fragen"
        title="Gut zu wissen"
        intro="Antworten auf die häufigsten Fragen – dieselben Informationen nennt Ihnen auch unser KI-Assistent."
      />
      {!site ? (
        <PageLoading />
      ) : (
        <>
          <section className="py-16">
            <Container className="max-w-4xl">
              <FaqList
                entries={unassignedEntries(site.knowledge, site.services, [
                  "faq",
                  "allgemein",
                  "leistungsdetails",
                  "sonstiges",
                ])}
              />
            </Container>
          </section>
          <CtaBand
            title="Ihre Frage ist nicht dabei?"
            text="Fragen Sie unseren KI-Assistenten – er kennt unsere Leistungen, Preise und Öffnungszeiten."
          />
        </>
      )}
    </>
  );
}

const PROCESS = [
  {
    icon: IconChat,
    title: "Anfrage",
    text: "Sie nennen dem KI-Assistenten Ihren Terminwunsch und erhalten eine Vorgangsnummer.",
  },
  { icon: IconCalendar, title: "Vorschlag", text: "Ein Mitarbeiter reserviert ein passendes Zeitfenster für Sie." },
  { icon: IconCheck, title: "Bestätigung", text: "Der Termin wird verbindlich bestätigt – auf Wunsch per E-Mail." },
];

/** Inhalt der Termin-Statusseite mit Abfrageformular. */
export function TerminPage() {
  return (
    <>
      <PageHero
        eyebrow="Terminstatus"
        title="Wie steht es um meinen Termin?"
        intro="Mit Vorgangsnummer und Telefonnummer sehen Sie den Stand Ihrer Anfrage – und können den Termin absagen oder verschieben."
      />
      <section className="py-16">
        <Container className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <StatusCheck />
          </div>
          <aside className="lg:col-span-2">
            <p className="font-display text-lg font-bold text-navy-900">So läuft eine Terminanfrage ab</p>
            <ol className="mt-5 space-y-6 border-l-2 border-navy-100 pl-6">
              {PROCESS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="relative">
                  <span className="absolute -left-[2.6rem] flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-white brand-surface">
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="font-display font-bold text-navy-900">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-navy-700">{text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-8 rounded-2xl bg-navy-50 p-5 text-sm text-navy-800">
              Erst die Bestätigung durch einen Mitarbeiter macht den Termin verbindlich. Sie finden die Vorgangsnummer
              in unserer E-Mail oder erfahren sie im Gespräch mit dem KI-Assistenten.
            </p>
          </aside>
        </Container>
      </section>
    </>
  );
}
