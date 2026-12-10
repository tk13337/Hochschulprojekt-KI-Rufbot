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
  HeroBackdrop,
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
      <section className="brand-surface brand-deep relative overflow-hidden bg-navy-900 text-white">
        <HeroBackdrop />
        <Container className="relative grid items-center gap-12 pb-28 pt-14 lg:grid-cols-2 lg:pb-36 lg:pt-20">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-navy-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              KI-Assistent rund um die Uhr erreichbar
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Ihr Auto in <span className="text-bordeaux-100">besten Händen</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-navy-100">
              {site?.company.description ?? "Freie Kfz-Meisterwerkstatt für alle Marken in Flensburg."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <CallButton large>Jetzt anrufen</CallButton>
              <Link
                href="/leistungen"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-7 py-3.5 font-semibold transition hover:bg-white/10"
              >
                Leistungen ansehen <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <HeroIllustration className="w-full max-w-xl animate-rise justify-self-center [animation-delay:150ms]" />
        </Container>
      </section>

      <Container className="relative z-10 -mt-16">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {STRENGTHS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="animate-rise rounded-2xl border border-navy-100 bg-white p-4 shadow-lg shadow-navy-900/5 sm:p-6"
              style={{ animationDelay: `${200 + i * 80}ms` }}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bordeaux-50 text-bordeaux-700 sm:h-11 sm:w-11">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <p className="mt-3 font-display text-sm font-bold text-navy-900 sm:mt-4 sm:text-base">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-navy-700 sm:text-sm">{text}</p>
            </li>
          ))}
        </ul>
      </Container>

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
              className="mb-10 inline-flex items-center gap-1.5 font-semibold text-bordeaux-700 hover:underline"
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

      <section className="bg-navy-50 py-20">
        <Container>
          <SectionTitle
            eyebrow="So einfach geht's"
            title="Termin anfragen – ohne Warteschleife"
            intro="Unser KI-Telefonassistent kennt unsere Leistungen, Preise und Öffnungszeiten."
            center
          />
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative rounded-2xl bg-white p-7 shadow-sm">
                <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-navy-100">
                  {i + 1}
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-white brand-surface">
                  <Icon className="h-6 w-6" />
                </span>
                <p className="mt-5 font-display text-lg font-bold text-navy-900">{title}</p>
                <p className="mt-2 leading-relaxed text-navy-700">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <CallButton large>Jetzt mit dem KI-Assistenten sprechen</CallButton>
            <Link
              href="/termin"
              className="inline-flex items-center gap-1.5 font-semibold text-navy-900 hover:underline"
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
            <div className="rounded-2xl border border-navy-100 p-7">
              <p className="font-display text-lg font-bold text-navy-900">Öffnungszeiten</p>
              <div className="mt-4">
                <OpeningHoursTable hours={company.opening_hours} />
              </div>
            </div>
            <div className="rounded-2xl border border-navy-100 p-7">
              <p className="font-display text-lg font-bold text-navy-900">Kontakt</p>
              <ul className="mt-4 space-y-4 text-navy-800">
                <li className="flex gap-3">
                  <IconPin className="h-5 w-5 shrink-0 text-bordeaux-700" /> {company.address}
                </li>
                <li className="flex gap-3">
                  <PhoneIcon className="h-5 w-5 shrink-0 text-bordeaux-700" /> {company.phone}
                </li>
                <li className="flex gap-3">
                  <IconMail className="h-5 w-5 shrink-0 text-bordeaux-700" /> {company.email}
                </li>
              </ul>
            </div>
            <Link href="/kontakt" className="group overflow-hidden rounded-2xl border border-navy-100">
              <MapIllustration className="h-48 w-full" />
              <span className="flex items-center justify-between px-7 py-4 font-semibold text-navy-900">
                Anfahrt & Parken{" "}
                <IconArrowRight className="h-4 w-4 text-bordeaux-700 transition group-hover:translate-x-1" />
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
