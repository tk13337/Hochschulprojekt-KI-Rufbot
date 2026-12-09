/**
 * Impressum und Datenschutzhinweise der Demo-Webseite.
 *
 * Die Werkstatt „NordWerk Kfz-Service“ ist fiktiv. Verantwortlich für die
 * Webseite ist das studentische Projektteam – die Kontaktangaben dafür stehen
 * zentral in PROJECT_CONTACT und müssen vom Team gepflegt werden.
 * Die Liste der Dienstleister entspricht der tatsächlich genutzten Infrastruktur
 * (Stand v1.0); bei neuen Diensten hier ergänzen.
 */

import type { ReactNode } from "react";

import { Container, PageHero } from "@/components/site/SiteSections";
import { RETENTION_DAYS } from "@/lib/privacy";

export const PROJECT_CONTACT = {
  team: "Projektteam KI-Rufbot (Tom, Mohammad, Akram)",
  context: "Software-Projekt im Wintersemester 2026/27, Hochschule Flensburg",
  supervisor: "Prof. Kai Petersen",
};

const PROCESSORS: { name: string; purpose: string; data: string }[] = [
  {
    name: "Vercel Inc.",
    purpose: "Hosting von Webseite und Server-Schnittstelle",
    data: "technische Zugriffsdaten (IP-Adresse, Zeitpunkt, aufgerufene Seite) in Server-Protokollen",
  },
  {
    name: "Neon Inc.",
    purpose: "Datenbank",
    data: "Gesprächsprotokolle, Termin- und Rückrufanfragen mit den von Ihnen genannten Angaben",
  },
  {
    name: "ElevenLabs Inc.",
    purpose: "Sprach-KI (Spracherkennung, Antworterzeugung, Sprachausgabe)",
    data: "Ihre Sprache während des Gesprächs und der daraus erzeugte Gesprächsverlauf",
  },
  {
    name: "Sendinblue GmbH (Brevo)",
    purpose: "Versand von E-Mail-Benachrichtigungen zu Terminanfragen",
    data: "E-Mail-Adresse, Name und Termindaten – nur wenn Sie eine E-Mail-Adresse angeben",
  },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-navy-100 py-8 first:border-t-0 first:pt-0">
      <h2 className="font-display text-xl font-bold text-navy-900">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-navy-800">
        {children}
      </div>
    </section>
  );
}

function DemoNotice() {
  return (
    <div className="mb-10 rounded-2xl border border-bordeaux-100 bg-bordeaux-50 px-6 py-4 text-sm text-bordeaux-800">
      <strong>Hinweis:</strong> „NordWerk Kfz-Service“ ist ein fiktives
      Unternehmen. Diese Webseite demonstriert einen KI-Telefonassistenten im
      Rahmen eines Hochschulprojekts. Bitte geben Sie im Gespräch keine echten
      sensiblen Daten an.
    </div>
  );
}

export function ImprintPage() {
  return (
    <>
      <PageHero
        eyebrow="Rechtliches"
        title="Impressum"
        intro="Angaben zum Betreiber dieser Demo-Webseite."
      />
      <Container className="py-16">
        <div className="mx-auto max-w-3xl">
          <DemoNotice />
          <Section title="Betreiber">
            <p>
              {PROJECT_CONTACT.team}
              <br />
              {PROJECT_CONTACT.context}
              <br />
              Betreuung: {PROJECT_CONTACT.supervisor}
            </p>
            <p>
              Die Webseite ist ein nicht kommerzielles Studienprojekt. Es werden
              keine Waren oder Dienstleistungen angeboten; Termine bei der
              fiktiven Werkstatt finden nicht statt.
            </p>
          </Section>
          <Section title="Inhalte">
            <p>
              Firmenname, Adresse, Telefonnummer, Preise und Leistungen der
              Werkstatt sind frei erfunden. Ähnlichkeiten mit tatsächlich
              existierenden Betrieben sind nicht beabsichtigt.
            </p>
          </Section>
          <Section title="Haftung für Links">
            <p>
              Für Inhalte externer Seiten, auf die verwiesen wird, sind
              ausschließlich deren Betreiber verantwortlich.
            </p>
          </Section>
        </div>
      </Container>
    </>
  );
}

export function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Rechtliches"
        title="Datenschutz"
        intro="Welche Daten beim Besuch dieser Seite und beim Gespräch mit dem KI-Assistenten verarbeitet werden."
      />
      <Container className="py-16">
        <div className="mx-auto max-w-3xl">
          <DemoNotice />
          <Section title="1. Verantwortlich">
            <p>
              {PROJECT_CONTACT.team}, {PROJECT_CONTACT.context}.
            </p>
          </Section>
          <Section title="2. Besuch der Webseite">
            <p>
              Beim Aufruf der Seiten verarbeitet unser Hosting-Anbieter
              technisch notwendige Zugriffsdaten (z. B. IP-Adresse, Zeitpunkt,
              aufgerufene Seite), um die Seite auszuliefern und vor Missbrauch
              zu schützen.
            </p>
            <p>
              Wir setzen{" "}
              <strong>
                keine Cookies, kein Tracking und keine Analyse-Dienste
              </strong>{" "}
              ein. Schriftarten werden von unserem eigenen Server geladen. Nur
              im Mitarbeiterbereich wird nach der Anmeldung ein Zugangsschlüssel
              im Speicher Ihres Browsers abgelegt; er wird beim Abmelden
              gelöscht.
            </p>
          </Section>
          <Section title="3. Gespräch mit dem KI-Assistenten">
            <p>
              Wenn Sie über den Hörer-Button ein Gespräch starten, sprechen Sie
              mit einer <strong>künstlichen Intelligenz</strong>, nicht mit
              einem Menschen. Ihre Sprache wird dafür über das Mikrofon Ihres
              Geräts aufgenommen, an die Sprach-KI übertragen und dort in Text
              umgewandelt und beantwortet. Das Gespräch startet erst, nachdem
              Sie diesem Hinweis zugestimmt haben.
            </p>
            <p>
              Gespeichert werden der Gesprächsverlauf als Text, eine
              Zusammenfassung sowie die Angaben, die Sie selbst nennen (z. B.
              Name, Telefonnummer, E-Mail-Adresse, Fahrzeug und Terminwunsch).
              Eine Audioaufnahme wird von uns nicht gespeichert.
            </p>
            <p>
              Zweck ist die Bearbeitung Ihres Anliegens (Terminanfrage, Rückruf,
              Auskunft). Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1
              lit. a DSGVO) bzw. die Anbahnung eines Auftrags (Art. 6 Abs. 1
              lit. b DSGVO).
            </p>
          </Section>
          <Section title="4. Speicherdauer">
            <p>
              Gesprächsprotokolle sowie abgeschlossene Termin- und
              Rückrufanfragen werden nach{" "}
              <strong>{RETENTION_DAYS} Tagen</strong> automatisch gelöscht.
              Offene Anfragen bleiben bis zu ihrer Bearbeitung gespeichert.
            </p>
          </Section>
          <Section title="5. Eingesetzte Dienstleister">
            <p>Folgende Dienstleister verarbeiten Daten in unserem Auftrag:</p>
            <ul className="space-y-3">
              {PROCESSORS.map((p) => (
                <li
                  key={p.name}
                  className="rounded-xl border border-navy-100 p-4"
                >
                  <p className="font-semibold text-navy-900">{p.name}</p>
                  <p className="text-sm">
                    <span className="text-navy-700">Zweck:</span> {p.purpose}
                  </p>
                  <p className="text-sm">
                    <span className="text-navy-700">Daten:</span> {p.data}
                  </p>
                </li>
              ))}
            </ul>
            <p className="text-sm">
              Einige Anbieter haben ihren Sitz in den USA. Die Übermittlung
              erfolgt auf Grundlage der jeweiligen Datenschutzvereinbarungen der
              Anbieter.
            </p>
          </Section>
          <Section title="6. Ihre Rechte">
            <p>
              Sie haben das Recht auf Auskunft, Berichtigung, Löschung und
              Einschränkung der Verarbeitung, auf Datenübertragbarkeit sowie auf
              Widerruf einer Einwilligung mit Wirkung für die Zukunft. Eine
              Terminanfrage können Sie jederzeit selbst über die Seite
              „Terminstatus“ absagen. Außerdem können Sie sich bei einer
              Datenschutz-Aufsichtsbehörde beschweren.
            </p>
          </Section>
        </div>
      </Container>
    </>
  );
}
