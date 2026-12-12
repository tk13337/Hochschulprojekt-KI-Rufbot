"use client";

/** Startseite der Firmen-Webseite: Einstieg, Stärken, Leistungen, Ablauf mit dem KI-Assistenten, Kontakt. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  HeroIllustration,
  IconArrowRight,
  IconBolt,
  IconCalendar,
  IconChat,
  IconCheck,
  IconDoc,
  IconMail,
  IconPin,
  IconWrench,
  MapIllustration,
} from "@/components/site/illustrations";
import {
  CallButton,
  Container,
  CtaBand,
  Eyebrow,
  PageLoading,
  SectionTitle,
  ServiceCard,
} from "@/components/site/SiteSections";
import { OpeningHoursTable, type SiteData, useSite } from "@/components/site/SiteShell";
import { PhoneIcon } from "@/components/site/CallWidget";

const STRENGTHS = [
  { icon: IconWrench, title: "Freie Meisterwerkstatt", text: "Für alle Marken – Wartung nach Herstellervorgaben." },
  { icon: IconBolt, title: "E- & Hybrid-kompetent", text: "Geschulte Mitarbeiter für Hochvoltsysteme." },
  { icon: IconDoc, title: "Kostenvoranschlag gratis", text: "Sie wissen vorher, was es kostet." },
  { icon: IconChat, title: "Immer erreichbar", text: "Unser KI-Assistent nimmt Anliegen rund um die Uhr an." },
];

const STEPS = [
  {
    icon: PhoneIcon,
    title: "Anrufen",
    text: "Klicken Sie auf den Hörer-Button. Unser KI-Assistent ist sofort für Sie da – auch abends und am Wochenende.",
  },
  {
    icon: IconChat,
    title: "Anliegen schildern",
    text: "Fragen zu Leistungen und Preisen beantwortet er direkt. Terminwünsche und Rückrufbitten nimmt er auf.",
  },
  {
    icon: IconCalendar,
    title: "Bestätigung erhalten",
    text: "Ein Mitarbeiter prüft Ihre Anfrage und bestätigt den Termin – per E-Mail und jederzeit auf der Statusseite.",
  },
];

/** Alte Direktlinks aus E-Mails (/?vorgang=NW-…) führen auf die neue Terminstatus-Seite. */
function useLegacyStatusLink() {
  const router = useRouter();
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("vorgang");
    if (reference) router.replace(`/termin?vorgang=${encodeURIComponent(reference)}`);
  }, [router]);
}

/** Inhalt der Startseite: Einstieg, Leistungen, Ablauf und Öffnungszeiten. */
export function HomePage() {
  useLegacyStatusLink();
  const site = useSite();

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-100 bg-ink-50">
        <Container className="relative grid items-center gap-12 pb-16 pt-12 lg:grid-cols-2 lg:pb-20 lg:pt-16">
          <div className="animate-rise">
            <Eyebrow>Freie Kfz-Meisterwerkstatt · Flensburg</Eyebrow>
            <h1 className="mt-5 font-display text-6xl font-extrabold uppercase leading-[0.9] tracking-tight text-ink-900 sm:text-7xl lg:text-8xl">
              Ihr Auto in <span className="text-rust-700">besten Händen.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-700">
              {site?.company.description ?? "Freie Kfz-Meisterwerkstatt für alle Marken in Flensburg."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CallButton large>Jetzt anrufen</CallButton>
              <Link
                href="/leistungen"
                className="inline-flex items-center gap-2 rounded-md border-2 border-ink-900 px-7 py-3 font-display text-lg font-bold uppercase tracking-wide text-ink-900 transition-colors hover:bg-ink-900 hover:text-ink-50"
              >
                Leistungen ansehen <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm font-medium text-ink-700">
              <span className="h-2 w-2 bg-emerald-600" aria-hidden="true" />
              Telefon-Assistent rund um die Uhr erreichbar
            </p>
          </div>
          <HeroIllustration className="w-full max-w-xl animate-rise justify-self-center [animation-delay:150ms]" />
        </Container>
      </section>

      <section className="border-b border-ink-100 bg-white">
        <Container>
          <ul className="grid grid-cols-2 divide-ink-100 lg:grid-cols-4 lg:divide-x">
            {STRENGTHS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="py-6 sm:py-8 lg:px-6 lg:first:pl-0 lg:last:pr-0">
                <Icon className="h-7 w-7 text-rust-700" />
                <p className="mt-3 font-display text-xl font-bold uppercase leading-tight text-ink-900">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {!site ? <PageLoading /> : <HomeContent site={site} />}
    </>
  );
}

function HomeContent({ site }: { site: SiteData }) {
  const { services, company } = site;
  return (
    <>
      <section className="py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Leistungen"
              title="Alles für Ihr Fahrzeug – aus einer Hand"
              intro="Von der Inspektion bis zum Unfallschaden. Ablauf, Dauer und Preise finden Sie bei jeder Leistung."
            />
            <Link
              href="/leistungen"
              className="mb-10 inline-flex items-center gap-1.5 font-semibold text-rust-700 hover:underline"
            >
              Alle {services.length} Leistungen <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((s) => (
              <ServiceCard key={s.slug} service={s} />
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-ink-50 py-20">
        <Container>
          <SectionTitle
            eyebrow="So einfach geht's"
            title="Termin anfragen – ohne Warteschleife"
            intro="Unser KI-Telefonassistent kennt unsere Leistungen, Preise und Öffnungszeiten."
            center
          />
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative border-t-4 border-ink-900 bg-white p-7">
                <span className="font-display text-6xl font-extrabold leading-none text-rust-700">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Icon className="absolute right-7 top-8 h-7 w-7 text-ink-700" />
                <p className="mt-4 font-display text-2xl font-bold uppercase text-ink-900">{title}</p>
                <p className="mt-2 leading-relaxed text-ink-700">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <CallButton large>Jetzt mit dem KI-Assistenten sprechen</CallButton>
            <Link
              href="/termin"
              className="inline-flex items-center gap-1.5 font-semibold text-ink-900 hover:underline"
            >
              <IconCheck className="h-5 w-5" /> Terminstatus prüfen
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-20">
        <Container>
          <SectionTitle eyebrow="Besuchen Sie uns" title="Öffnungszeiten & Kontakt" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-md border border-ink-100 p-7">
              <p className="font-display text-2xl font-bold uppercase text-ink-900">Öffnungszeiten</p>
              <div className="mt-4">
                <OpeningHoursTable hours={company.opening_hours} />
              </div>
            </div>
            <div className="rounded-md border border-ink-100 p-7">
              <p className="font-display text-2xl font-bold uppercase text-ink-900">Kontakt</p>
              <ul className="mt-4 space-y-4 text-ink-800">
                <li className="flex gap-3">
                  <IconPin className="h-5 w-5 shrink-0 text-rust-700" /> {company.address}
                </li>
                <li className="flex gap-3">
                  <PhoneIcon className="h-5 w-5 shrink-0 text-rust-700" /> {company.phone}
                </li>
                <li className="flex gap-3">
                  <IconMail className="h-5 w-5 shrink-0 text-rust-700" /> {company.email}
                </li>
              </ul>
            </div>
            <Link href="/kontakt" className="group overflow-hidden rounded-md border border-ink-100">
              <MapIllustration className="h-48 w-full" />
              <span className="flex items-center justify-between px-7 py-4 font-semibold text-ink-900">
                Anfahrt & Parken{" "}
                <IconArrowRight className="h-4 w-4 text-rust-700 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </Container>
      </section>

      <CtaBand
        title="Fragen oder Terminwunsch?"
        text="Unser KI-Assistent beantwortet Ihre Fragen sofort und nimmt Terminwünsche auf – rund um die Uhr."
      />
    </>
  );
}
