"use client";

/**
 * Startseite der Firmen-Webseite als Folge von Foto-Szenen über die volle Bildschirmhöhe:
 * Morgens in der Werkstatt → Handwerk → Leistungen → nachts nimmt der KI-Assistent ab → Kontakt → Feierabend.
 * Die Fotos sind KI-generiert (public/scenes, siehe README dort); alle Texte und Daten kommen wie bisher
 * aus Firmendaten und Wissensbasis.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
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
import { Reveal, Scene, SplitWords } from "@/components/site/motion";
import {
  CallButton,
  Container,
  PageLoading,
  SectionTitle,
  ServiceCard,
  pillGlass,
  pillOutline,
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

/** Große Szenen-Überschrift in Weiß (auf Foto). */
function SceneTitle({ as: Tag = "h2", children }: { as?: "h1" | "h2"; children: React.ReactNode }) {
  return (
    <Tag className="max-w-3xl font-display text-6xl uppercase leading-[0.95] text-white sm:text-7xl lg:text-[6.5rem]">
      <SplitWords>{children}</SplitWords>
    </Tag>
  );
}

function SceneEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-5 flex items-center gap-3 font-display text-sm font-bold uppercase tracking-[0.3em] text-[#d4c4ab]">
      <span aria-hidden="true" className="h-px w-12 bg-[#c8b79e]" />
      {children}
    </p>
  );
}

/** Inhalt der Startseite: Szenen, Leistungen, Ablauf und Öffnungszeiten. */
export function HomePage() {
  useLegacyStatusLink();
  const site = useSite();

  return (
    <>
      <Scene image="/scenes/morgen.webp" alt="Werkstatthalle im Morgenlicht mit einem Auto auf der Hebebühne" first>
        <SceneEyebrow>Freie Kfz-Meisterwerkstatt · Flensburg</SceneEyebrow>
        <SceneTitle as="h1">
          Ihr Auto in <span className="accent-text">besten Händen.</span>
        </SceneTitle>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-100 sm:text-xl">
          {site?.company.description ?? "Freie Kfz-Meisterwerkstatt für alle Marken in Flensburg."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <CallButton large>Jetzt anrufen</CallButton>
          <Link href="/leistungen" className={`${pillGlass} py-4 pl-7 pr-6 text-lg tracking-[0.08em]`}>
            Leistungen ansehen
            <IconArrowRight className="h-4 w-4 transition duration-300 group-hover/pill:translate-x-1" />
          </Link>
        </div>
        <p className="mt-6 flex items-center gap-2 text-sm font-medium text-ink-100">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Telefon-Assistent rund um die Uhr erreichbar
        </p>
      </Scene>

      {/* Stärken als ruhige Reihe: feine Linien statt Karten, Nummer in Sand */}
      <section aria-label="Unsere Stärken" className="border-y border-ink-100 bg-ink-50">
        <Container>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4">
            {STRENGTHS.map(({ icon: Icon, title, text }, i) => (
              <Reveal
                as="li"
                key={title}
                delay={i * 120}
                className="group border-ink-100 py-10 max-lg:border-b sm:px-8 sm:max-lg:odd:pl-0 lg:border-l lg:px-8 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
              >
                <div className="flex items-center justify-between text-rust-700">
                  <span className="font-display text-sm tracking-[0.3em]">{String(i + 1).padStart(2, "0")}</span>
                  <Icon className="h-5 w-5 opacity-70 transition duration-500 group-hover:opacity-100" />
                </div>
                <span
                  aria-hidden="true"
                  className="mt-5 block h-px w-8 bg-rust-700 transition-[width] duration-700 group-hover:w-16"
                />
                <p className="mt-5 font-display text-2xl uppercase leading-tight text-ink-900">{title}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">{text}</p>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      <Scene image="/scenes/handwerk.webp" alt="Mechaniker montiert einen Bremssattel an einer Bremsscheibe">
        <SceneEyebrow>Handwerk</SceneEyebrow>
        <SceneTitle>
          Meisterhand.
          <br />
          <span className="accent-text">Jede Marke.</span>
        </SceneTitle>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-100">
          Von der Inspektion über Bremsen bis zum Zahnriemen – mit Originalteilen oder geprüfter Qualität, und immer mit
          Kostenvoranschlag vorab.
        </p>
      </Scene>

      {!site ? <PageLoading /> : <HomeContent site={site} />}
    </>
  );
}

function HomeContent({ site }: { site: SiteData }) {
  const { services, company } = site;
  return (
    <>
      <section className="relative isolate py-24">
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
            {services.slice(0, 6).map((s, i) => (
              <Reveal key={s.slug} delay={(i % 3) * 110} className="flex *:w-full">
                <ServiceCard service={s} />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <Scene image="/scenes/nacht.webp" alt="Werkstatt bei Nacht, das Rolltor halb offen und innen Licht">
        <SceneEyebrow>Rund um die Uhr</SceneEyebrow>
        <SceneTitle>
          Wir schlafen.
          <br />
          <span className="accent-text">Unser Assistent nicht.</span>
        </SceneTitle>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-100">
          Auch nachts und am Wochenende beantwortet unser KI-Telefonassistent Fragen zu Leistungen, Preisen und
          Öffnungszeiten – und nimmt Ihren Terminwunsch auf.
        </p>
        <div className="mt-8">
          <CallButton large>Mit dem KI-Assistenten sprechen</CallButton>
        </div>
      </Scene>

      <section className="relative isolate bg-ink-50 py-24">
        <Container>
          <SectionTitle
            eyebrow="So einfach geht's"
            title="Termin anfragen – ohne Warteschleife"
            intro="Unser KI-Telefonassistent kennt unsere Leistungen, Preise und Öffnungszeiten."
            center
          />
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <Reveal as="li" key={title} delay={i * 140} className="group relative border-t border-ink-900 pt-8">
                <span className="font-display text-7xl font-extralight leading-none text-rust-700">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Icon className="absolute right-0 top-9 h-6 w-6 text-ink-700" />
                <p className="mt-4 font-display text-2xl font-bold uppercase text-ink-900">{title}</p>
                <p className="mt-2 leading-relaxed text-ink-700">{text}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/termin" className={`${pillOutline} py-3.5 pl-6 pr-7 text-base tracking-[0.08em]`}>
              <IconCheck className="h-5 w-5" /> Terminstatus prüfen
            </Link>
          </Reveal>
        </Container>
      </section>

      <section className="py-24">
        <Container>
          <SectionTitle eyebrow="Besuchen Sie uns" title="Öffnungszeiten & Kontakt" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Reveal className="rounded-sm border border-ink-100 bg-white p-8">
              <p className="font-display text-2xl font-bold uppercase text-ink-900">Öffnungszeiten</p>
              <div className="mt-4">
                <OpeningHoursTable hours={company.opening_hours} />
              </div>
            </Reveal>
            <Reveal delay={110} className="rounded-sm border border-ink-100 bg-white p-8">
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
            </Reveal>
            <Reveal delay={220}>
              <Link
                href="/kontakt"
                className="group block overflow-hidden rounded-sm border border-ink-100 bg-white transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-black/10 motion-reduce:hover:translate-y-0"
              >
                <MapIllustration className="h-48 w-full" />
                <span className="flex items-center justify-between px-7 py-4 font-semibold text-ink-900">
                  Anfahrt & Parken{" "}
                  <IconArrowRight className="h-4 w-4 text-rust-700 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          </div>
        </Container>
      </section>

      <Scene image="/scenes/abend.webp" alt="Frisch gewartetes Auto vor der Werkstatt in der Abenddämmerung" last>
        <SceneEyebrow>Feierabend</SceneEyebrow>
        <SceneTitle>
          Gute Fahrt.
          <br />
          <span className="accent-text">Bis zum nächsten Mal.</span>
        </SceneTitle>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-100">
          Fragen oder Terminwunsch? Unser KI-Assistent beantwortet Ihre Fragen sofort und nimmt Terminwünsche auf – rund
          um die Uhr.
        </p>
        <div className="mt-8">
          <CallButton large>KI-Assistent anrufen</CallButton>
        </div>
      </Scene>
    </>
  );
}
