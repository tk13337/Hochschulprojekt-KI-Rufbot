"use client";

/**
 * Rahmen des Mitarbeiter-Dashboards: Seitenleiste mit Navigation und Zählern offener Vorgänge,
 * Kopfzeile mit Suche (Strg+K), Hell/Dunkel-Umschalter und Live-Hinweisen. Ohne gültige Anmeldung
 * wird auf die Login-Seite umgeleitet.
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ComponentType, type ReactNode, type SVGProps, useEffect, useState, useSyncExternalStore } from "react";

import { Brand } from "@/components/layout/Brand";
import { AlertBell, LiveToasts, useLiveAlerts } from "@/components/live/LiveAlerts";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  IconBook,
  IconCalendar,
  IconPrinter,
  IconChat,
  IconClose,
  IconCog,
  IconExternal,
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
import { LOGOUT_EVENT, apiFetch, clearToken, getToken } from "@/lib/api";
import type { DashboardStats, User } from "@/lib/types";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  count?: (s: DashboardStats) => number;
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
      { href: "/dashboard/einstellungen", label: "Einstellungen", icon: IconCog },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

// Dunkler Verlauf mit dezentem Bordeaux-Schein oben links
const SIDEBAR_BG =
  "bg-navy-950 bg-[radial-gradient(120%_60%_at_0%_0%,rgba(142,42,55,0.28),transparent_60%),linear-gradient(180deg,#06111f_0%,#0b1f3a_100%)]";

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
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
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
  const current = ALL_ITEMS.find((i) => isActive(pathname, i.href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
          <Brand light />
        </Link>
        <button
          type="button"
          className="rounded-lg p-2 text-navy-100 hover:bg-white/10 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Menü schließen"
        >
          <IconClose className="h-5 w-5" />
        </button>
      </div>
      <nav aria-label="Dashboard-Navigation" className="flex flex-1 flex-col gap-8 overflow-y-auto px-4 py-6">
        {NAV_GROUPS.map((group, gi) => (
          // letzte Gruppe („Verwaltung“) rückt nach unten, wenn Platz ist
          <div key={group.title} className={gi === NAV_GROUPS.length - 1 ? "mt-auto" : ""}>
            <h2 className="mb-4 flex items-center gap-3 px-3 font-display text-2xl font-extrabold tracking-tight text-white">
              <span
                aria-hidden="true"
                className="h-6 w-1 rounded-full bg-gradient-to-b from-bordeaux-600 to-bordeaux-800"
              />
              {group.title}
            </h2>
            <ul className="space-y-1.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const count = stats && item.count ? item.count(stats) : 0;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-4 rounded-2xl px-3 py-2.5 text-base transition-all duration-200 ${
                        active
                          ? "bg-white text-navy-900 shadow-lg shadow-black/30"
                          : "text-navy-100/85 hover:bg-white/[0.08] hover:text-white motion-safe:hover:translate-x-1"
                      }`}
                    >
                      {/* Leuchtmarke links am aktiven Punkt */}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-4 top-1/2 h-8 w-1.5 -translate-y-1/2 rounded-r-full bg-bordeaux-600 shadow-[0_0_12px_2px] shadow-bordeaux-600/70"
                        />
                      )}
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                          active
                            ? "bg-bordeaux-50 text-bordeaux-700"
                            : "bg-white/[0.06] text-navy-100/70 group-hover:bg-white/[0.12] group-hover:text-white motion-safe:group-hover:scale-110"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={`flex-1 ${active ? "font-semibold" : "font-medium"}`}>{item.label}</span>
                      {count > 0 && (
                        <span
                          className="min-w-6 rounded-full bg-bordeaux-600 px-2 py-0.5 text-center text-xs font-semibold text-white shadow-[0_0_10px] shadow-bordeaux-600/60"
                          aria-label={`${count} offen`}
                        >
                          {count}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-2 border-t border-white/10 px-4 py-4">
        <Link
          href="/"
          className="flex items-center gap-3.5 rounded-xl px-3.5 py-2 text-[13px] text-navy-100/70 hover:bg-white/[0.07] hover:text-white"
        >
          <IconExternal className="h-4 w-4" /> Zur Webseite
        </Link>
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-700 text-sm font-semibold text-white">
            {user ? initials(user.full_name) : "…"}
          </span>
          <div className="min-w-0 flex-1 leading-tight" title={user?.email}>
            {user ? (
              <>
                <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
                <p className="mt-1 truncate text-xs text-navy-100/60">
                  {user.role === "admin" ? "Administrator" : "Mitarbeiter"}
                </p>
              </>
            ) : (
              <p className="text-xs text-navy-100">Anmeldung wird geprüft …</p>
            )}
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-2 text-navy-100/70 hover:bg-white/10 hover:text-white"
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
    <div className="app-theme flex min-h-screen bg-navy-50 font-ui print:block print:bg-white">
      <aside
        className={`hidden print:hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-80 lg:shrink-0 brand-surface ${SIDEBAR_BG}`}
      >
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#06111f]/60 backdrop-blur-sm"
            aria-label="Menü schließen"
            onClick={() => setMenuOpen(false)}
          />
          <aside className={`absolute inset-y-0 left-0 w-80 max-w-[85vw] shadow-2xl brand-surface ${SIDEBAR_BG}`}>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex print:hidden items-center gap-3 border-b border-navy-100 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-8">
          <button
            type="button"
            className="rounded-lg p-2 text-navy-900 hover:bg-navy-50 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Menü öffnen"
          >
            <IconMenu className="h-5 w-5" />
          </button>
          <p className="hidden shrink-0 text-sm text-navy-700 lg:block">
            <span className="hidden xl:inline">Mitarbeiterbereich / </span>
            <span className="font-semibold text-navy-900">
              {current?.label ?? (pathname === "/dashboard/kunde" ? "Kundenhistorie" : "Dashboard")}
            </span>
          </p>
          <div className="flex flex-1 justify-center">
            <GlobalSearch />
          </div>
          <ThemeToggle />
          <AlertBell />
          <p className="hidden shrink-0 text-sm text-navy-700 2xl:block">{today}</p>
        </header>
        <main className="dash-type flex-1 px-4 py-6 sm:px-8 lg:py-10 print:p-0">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
      <LiveToasts toasts={live.toasts} onDismiss={live.dismiss} />
    </div>
  );
}
