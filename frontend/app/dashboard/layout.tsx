"use client";

/**
 * Rahmen des Mitarbeiter-Dashboards: Seitenleiste mit Navigation, Zählern offener Vorgänge und Markierungen (US-37),
 * Kopfzeile mit Suche (Strg+K), Hell/Dunkel-Umschalter und Live-Hinweisen. Ohne gültige Anmeldung
 * wird auf die Login-Seite umgeleitet.
 */

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  type ComponentType,
  type ReactNode,
  type SVGProps,
  Suspense,
  type CSSProperties,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Brand } from "@/components/layout/Brand";
import { AlertBell, LiveToasts, useLiveAlerts } from "@/components/live/LiveAlerts";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  IconBook,
  IconCalendar,
  IconPrinter,
  IconChat,
  IconClock,
  IconClose,
  IconCog,
  IconExternal,
  IconFlag,
  IconGrid,
  IconInbox,
  IconLogout,
  IconMenu,
  IconPhoneBack,
  IconShield,
  IconTrend,
  IconUsers,
} from "@/components/ui/icons";
import { LIVE_REFRESH_MS } from "@/hooks/useApi";
import { getAlertSettings } from "@/lib/alertSettings";
import { DATA_CHANGED_EVENT, LOGOUT_EVENT, apiFetch, clearToken, getToken } from "@/lib/api";
import { MARKER_LABELS } from "@/lib/labels";
import type { DashboardStats, Marker, User } from "@/lib/types";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  count?: (s: DashboardStats) => number;
  /** nur für Administratoren sichtbar (US-41) */
  adminOnly?: boolean;
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Tagesgeschäft",
    items: [
      { href: "/dashboard", label: "Übersicht", icon: IconGrid },
      { href: "/dashboard/gespraeche", label: "Gespräche", icon: IconChat },
      { href: "/dashboard/termine", label: "Terminanfragen", icon: IconInbox, count: (s) => s.appointments_open },
      { href: "/dashboard/rueckrufe", label: "Rückrufwünsche", icon: IconPhoneBack, count: (s) => s.callbacks_open },
      { href: "/dashboard/kunden", label: "Kunden", icon: IconUsers },
      { href: "/dashboard/kalender", label: "Kalender", icon: IconCalendar },
      { href: "/dashboard/tagesplan", label: "Tagesplan", icon: IconPrinter },
      { href: "/dashboard/statistik", label: "Statistik", icon: IconTrend },
      { href: "/dashboard/qualitaet", label: "KI-Qualität", icon: IconShield },
    ],
  },
  {
    title: "Verwaltung",
    items: [
      { href: "/dashboard/wissensbasis", label: "Wissensbasis", icon: IconBook },
      { href: "/dashboard/aktivitaeten", label: "Aktivitäten", icon: IconClock, adminOnly: true },
      { href: "/dashboard/einstellungen", label: "Einstellungen", icon: IconCog },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const MARKER_PAGE = "/dashboard/markierungen";
// Farbe des Fähnchens je Markierung (passend zu den Etiketten in den Listen)
const MARKER_COLORS: Record<Marker, string> = {
  dringend: "text-red-400",
  unfall_versicherung: "text-sky-300",
  wartet_auf_teile: "text-amber-300",
  rueckfrage_kunde: "text-ink-100/70",
};
const MARKERS = Object.keys(MARKER_LABELS) as Marker[];

// Seitenleiste in festem Anthrazit (unabhängig vom Hell-/Dunkelmodus), ohne Verlauf
const SIDEBAR_BG = "bg-[#121212]";

// Heutiges Datum erst im Browser (beim Vorrendern gibt es keine „aktuelle“ Zeit – vgl. DEF-007)
const noSubscribe = () => () => {};
const todayLabel = () =>
  new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(),
  );
const noDateOnServer = () => "";

function isActive(pathname: string, href: string): boolean {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/**
 * Geschützter Mitarbeiterbereich.
 *
 * Ohne gültige Anmeldung wird auf /login umgeleitet. Die eigentliche
 * Zugriffskontrolle erfolgt im Backend: Jede API-Anfrage prüft das Token, ohne
 * Token liefert das Backend keine Daten (401).
 * Das Layout rendert `children` immer (Vorgabe von Next.js 16 für „Instant
 * Navigation“); die Umleitung erfolgt im Effekt.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const live = useLiveAlerts();
  const handleActivity = live.handle;

  useEffect(() => {
    const toLogin = () => router.replace("/login");
    if (!getToken()) {
      toLogin();
      return;
    }
    apiFetch<User>("/api/auth/me").then(setUser).catch(toLogin);
    window.addEventListener(LOGOUT_EVENT, toLogin);
    return () => window.removeEventListener(LOGOUT_EVENT, toLogin);
  }, [router]);

  // Zähler „offen“ und Live-Hinweise – bei jedem Seitenwechsel und alle 30 s. Bei verstecktem Tab nur,
  // wenn Desktop-Benachrichtigungen eingeschaltet sind (sonst unnötige Anfragen).
  useEffect(() => {
    const load = () => {
      if (!getToken()) return;
      if (document.visibilityState !== "visible" && !getAlertSettings().desktop) return;
      apiFetch<DashboardStats>("/api/dashboard/stats")
        .then((s) => {
          setStats(s);
          handleActivity(s.recent_activity);
        })
        .catch(() => setStats(null));
    };
    load();
    const timer = window.setInterval(load, LIVE_REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    window.addEventListener(DATA_CHANGED_EVENT, load); // Zähler sofort nach Status- oder Markierungswechsel
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener(DATA_CHANGED_EVENT, load);
    };
  }, [pathname, handleActivity]);

  // Offene Vorgänge im Browser-Tab anzeigen, z. B. „(3) KI-Rufbot …“ – sichtbar auch in einem anderen Tab
  const openCount = stats ? stats.appointments_open + stats.callbacks_open : 0;
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = openCount > 0 ? `(${openCount}) ${base}` : base;
  }, [openCount, pathname]);

  function logout() {
    clearToken();
    router.replace("/login");
  }

  const today = useSyncExternalStore(noSubscribe, todayLabel, noDateOnServer);
  const current =
    ALL_ITEMS.find((i) => isActive(pathname, i.href)) ??
    (pathname === MARKER_PAGE ? { label: "Markierungen" } : undefined);

  const sidebar = (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      {/* Hintergrund: Werkstattfoto unten, warm schwarz-weiß – nur Dekoration */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[45%]">
        <Image src="/scenes/handwerk.webp" alt="" fill sizes="320px" className="object-cover opacity-[0.18]" />
        <div className="photo-tone" />
        <div className="absolute inset-0 bg-linear-to-b from-[#121212] via-[#121212]/70 to-[#121212]/40" />
      </div>
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
          <Brand light />
        </Link>
        <button
          type="button"
          className="rounded-full p-2 text-ink-100 hover:bg-white/10 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Menü schließen"
        >
          <IconClose className="h-5 w-5" />
        </button>
      </div>
      <nav
        aria-label="Dashboard-Navigation"
        className="relative flex flex-1 flex-col gap-8 overflow-y-auto px-4 py-6 [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin]"
      >
        <ActiveGlider />
        {NAV_GROUPS.map((group, gi) => (
          // letzte Gruppe („Verwaltung“) rückt nach unten, wenn Platz ist
          <div key={group.title} className={gi === NAV_GROUPS.length - 1 ? "mt-auto" : ""}>
            <GroupTitle>{group.title}</GroupTitle>
            <ul className="space-y-1.5">
              {group.items
                .filter((item) => !item.adminOnly || user?.role === "admin")
                .map((item, i) => (
                  <NavLink
                    key={item.href}
                    index={i + gi * 13}
                    href={item.href}
                    label={item.label}
                    icon={<item.icon className="h-5 w-5" />}
                    active={isActive(pathname, item.href)}
                    count={stats && item.count ? item.count(stats) : 0}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ))}
            </ul>
            {gi === 0 && (
              // Markierungen direkt unter dem Tagesgeschäft; aktiver Eintrag hängt von ?m= ab (daher Suspense)
              <div className="mt-8">
                <GroupTitle>Markierungen</GroupTitle>
                <Suspense fallback={<MarkerLinks stats={stats} current={null} onNavigate={() => setMenuOpen(false)} />}>
                  <MarkerLinksFromUrl stats={stats} onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              </div>
            )}
          </div>
        ))}
      </nav>
      <div className="space-y-2 border-t border-white/10 px-4 py-4">
        <Link
          href="/"
          className="flex items-center gap-3.5 rounded-full px-3.5 py-2 text-[13px] text-ink-100/70 hover:bg-white/[0.07] hover:text-white"
        >
          <IconExternal className="h-4 w-4" /> Zur Webseite
        </Link>
        <div className="flex items-center gap-3 rounded-full bg-white/[0.06] py-2 pl-2 pr-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full accent-fill font-display text-base font-bold">
            {user ? initials(user.full_name) : "…"}
          </span>
          <div className="min-w-0 flex-1 leading-tight" title={user?.email}>
            {user ? (
              <>
                <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
                <p className="mt-1 truncate text-xs text-ink-100/60">
                  {user.role === "admin" ? "Administrator" : "Mitarbeiter"}
                </p>
              </>
            ) : (
              <p className="text-xs text-ink-100">Anmeldung wird geprüft …</p>
            )}
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-full p-2 text-ink-100/70 hover:bg-white/10 hover:text-white"
            aria-label="Abmelden"
            title="Abmelden"
          >
            <IconLogout className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-theme flex min-h-screen bg-ink-50 font-ui print:block print:bg-white">
      <aside
        className={`hidden print:hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-80 lg:shrink-0 brand-surface ${SIDEBAR_BG}`}
      >
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#121212]/60 backdrop-blur-sm motion-safe:animate-[fade-in_0.25s_ease-out]"
            aria-label="Menü schließen"
            onClick={() => setMenuOpen(false)}
          />
          <aside
            className={`absolute inset-y-0 left-0 w-80 max-w-[85vw] shadow-2xl brand-surface motion-safe:animate-[slide-in_0.3s_cubic-bezier(0.2,0.8,0.2,1)] ${SIDEBAR_BG}`}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex print:hidden items-center gap-3 border-b border-ink-100 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-8">
          <button
            type="button"
            className="rounded-full p-2 text-ink-900 hover:bg-ink-50 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Menü öffnen"
          >
            <IconMenu className="h-5 w-5" />
          </button>
          <p className="hidden shrink-0 text-sm text-ink-700 lg:block">
            <span className="hidden xl:inline">Mitarbeiterbereich / </span>
            <span className="font-semibold text-ink-900">
              {current?.label ?? (pathname === "/dashboard/kunde" ? "Kundenhistorie" : "Dashboard")}
            </span>
          </p>
          <div className="flex flex-1 justify-center">
            <GlobalSearch />
          </div>
          <ThemeToggle />
          <AlertBell />
          <p className="hidden shrink-0 text-sm text-ink-700 2xl:block">{today}</p>
        </header>
        <main className="dash-type relative isolate flex-1 px-4 py-6 sm:px-8 lg:py-10 print:p-0">
          {/* Beim Seitenwechsel blenden die Bausteine der Seite kurz nacheinander ein (globals.css: .dash-page) */}
          <div key={pathname} className="dash-page mx-auto max-w-6xl">
            {children}
          </div>
        </main>
      </div>
      <LiveToasts toasts={live.toasts} onDismiss={live.dismiss} />
    </div>
  );
}

function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-3 px-3 font-display text-xs font-bold uppercase tracking-[0.24em] text-[#d4c4ab]">
      <span aria-hidden="true" className="h-px w-6 bg-rust-600" />
      {children}
    </h2>
  );
}

/** Ein Eintrag der Seitenleiste; `quiet` zeigt den Zähler zurückhaltend (Markierungen statt „offen“). */
/**
 * Dezente Fläche mit feiner Sandlinie, die beim Seitenwechsel zum aktiven Eintrag der Seitenleiste gleitet.
 * Misst die Lage über offsetTop/offsetLeft, damit die Einblend-Animation der Einträge nicht stört.
 */
function ActiveGlider() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const glider = ref.current;
    const nav = glider?.parentElement;
    if (!glider || !nav) return;
    let first = true;
    const place = () => {
      const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
      // noch nicht gelayoutet (z. B. ausgeblendete Seitenleiste): später erneut messen
      if (!active || active.offsetHeight === 0) {
        glider.style.opacity = "0";
        return;
      }
      // Lage bis zur Leiste aufsummieren: während der Einblend-Animation ist der gleitende Eintrag
      // selbst Bezugselement für offsetTop (Transformation), daher die Kette bis zur Leiste ablaufen
      let left = 0;
      let top = 0;
      for (let el: HTMLElement | null = active; el && el !== nav; el = el.offsetParent as HTMLElement | null) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      glider.style.transitionDuration = first ? "0s" : "";
      glider.style.transform = `translate(${left}px, ${top}px)`;
      glider.style.width = `${active.offsetWidth}px`;
      glider.style.height = `${active.offsetHeight}px`;
      glider.style.opacity = "1";
      first = false;
    };
    place();
    const mutations = new MutationObserver(place);
    mutations.observe(nav, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current"] });
    // Größenänderungen der Gruppen (Schriften geladen, Zähler erscheinen) verschieben die Einträge
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    resize?.observe(nav);
    for (const child of Array.from(nav.children)) resize?.observe(child);
    document.fonts?.ready.then(place);
    return () => {
      mutations.disconnect();
      resize?.disconnect();
    };
  }, []);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 rounded-[2px] bg-white/[0.07] opacity-0 transition-[transform,width,height,opacity] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
    >
      {/* Leuchtmarke am linken Rand */}
      <span className="absolute -left-4 top-1/2 h-full w-px -translate-y-1/2 bg-[#c8b79e]" />
    </span>
  );
}

function NavLink({
  href,
  label,
  icon,
  active,
  count,
  onNavigate,
  quiet = false,
  index = 0,
}: {
  index?: number;
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  count: number;
  onNavigate: () => void;
  quiet?: boolean;
}) {
  return (
    <li className="side-item" style={{ "--i": index } as CSSProperties}>
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`group relative flex items-center gap-4 rounded-[2px] py-2 pl-2 pr-4 text-[15px] transition-all duration-300 ${
          active
            ? "text-white"
            : "text-ink-100/85 hover:bg-white/[0.07] hover:text-white motion-safe:hover:translate-x-1"
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] transition-all duration-300 ${
            active
              ? "accent-fill"
              : "hover-accent-fill bg-white/[0.06] text-ink-100/70 motion-safe:group-hover:scale-110"
          }`}
        >
          {icon}
        </span>
        <span className={`flex-1 ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
        {count > 0 && (
          <span
            className={
              quiet
                ? `min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${active ? "bg-ink-100 text-ink-900" : "bg-white/15 text-white"}`
                : "accent-fill relative isolate min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-bold"
            }
            aria-label={`${count} offen`}
          >
            {/* offene Vorgänge pulsieren sanft */}
            {!quiet && (
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-[#c8b79e]/60 motion-safe:animate-[badge-ping_3s_ease-out_infinite]"
              />
            )}
            {count}
          </span>
        )}
      </Link>
    </li>
  );
}

function MarkerLinksFromUrl(props: { stats: DashboardStats | null; onNavigate: () => void }) {
  const pathname = usePathname();
  const m = useSearchParams().get("m");
  const current = pathname === MARKER_PAGE && m && m in MARKER_LABELS ? (m as Marker) : null;
  return <MarkerLinks {...props} current={current} />;
}

/** Je Markierung ein Eintrag mit der Zahl offener Vorgänge; führt zur Sammelseite `/dashboard/markierungen`. */
function MarkerLinks({
  stats,
  current,
  onNavigate,
}: {
  stats: DashboardStats | null;
  current: Marker | null;
  onNavigate: () => void;
}) {
  return (
    <ul className="space-y-1.5">
      {MARKERS.map((m, i) => (
        <NavLink
          key={m}
          index={i + 9}
          href={`${MARKER_PAGE}?m=${m}`}
          label={MARKER_LABELS[m].label}
          icon={<IconFlag className={`h-5 w-5 ${current === m ? "" : MARKER_COLORS[m]}`} />}
          active={current === m}
          count={stats?.marker_counts?.[m] ?? 0}
          onNavigate={onNavigate}
          quiet
        />
      ))}
    </ul>
  );
}
