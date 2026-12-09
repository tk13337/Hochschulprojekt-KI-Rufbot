"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ComponentType, type ReactNode, type SVGProps, useEffect, useState, useSyncExternalStore } from "react";

import { Brand } from "@/components/layout/Brand";
import {
  IconBook,
  IconCalendar,
  IconChat,
  IconClose,
  IconCog,
  IconExternal,
  IconGrid,
  IconInbox,
  IconLogout,
  IconMenu,
  IconPhoneBack,
} from "@/components/ui/icons";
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
      { href: "/dashboard/kalender", label: "Kalender", icon: IconCalendar },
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

// Heutiges Datum erst im Browser (beim Vorrendern gibt es keine „aktuelle“ Zeit – vgl. DEF-007)
const noSubscribe = () => () => {};
const todayLabel = () =>
  new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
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

  useEffect(() => {
    const toLogin = () => router.replace("/login");
    if (!getToken()) {
      toLogin();
      return;
    }
    apiFetch<User>("/api/auth/me")
      .then(setUser)
      .catch(toLogin);
    window.addEventListener(LOGOUT_EVENT, toLogin);
    return () => window.removeEventListener(LOGOUT_EVENT, toLogin);
  }, [router]);

  // Zähler „offen“ in der Navigation – bei jedem Seitenwechsel aktualisiert
  useEffect(() => {
    if (!getToken()) return;
    apiFetch<DashboardStats>("/api/dashboard/stats")
      .then(setStats)
      .catch(() => setStats(null));
  }, [pathname]);

  function logout() {
    clearToken();
    router.replace("/login");
  }

  const today = useSyncExternalStore(noSubscribe, todayLabel, noDateOnServer);
  const current = ALL_ITEMS.find((i) => isActive(pathname, i.href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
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
      <nav aria-label="Dashboard-Navigation" className="flex-1 overflow-y-auto px-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="mb-6">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-100/50">{group.title}</p>
            <ul className="space-y-1">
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
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                        active ? "bg-white text-navy-900 shadow-sm" : "text-navy-100 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? "text-bordeaux-700" : "text-navy-100/70 group-hover:text-white"}`} />
                      <span className="flex-1 font-medium">{item.label}</span>
                      {count > 0 && (
                        <span
                          className={`min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${
                            active ? "bg-bordeaux-700 text-white" : "bg-bordeaux-600 text-white"
                          }`}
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
      <div className="border-t border-white/10 p-4">
        <Link
          href="/"
          className="mb-3 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-navy-100 hover:bg-white/10 hover:text-white"
        >
          <IconExternal className="h-4 w-4" /> Zur Webseite
        </Link>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-700 text-xs font-bold text-white">
            {user ? initials(user.full_name) : "…"}
          </span>
          <div className="min-w-0 flex-1 text-xs">
            {user ? (
              <>
                <p className="truncate font-semibold text-white">{user.full_name}</p>
                <p className="truncate text-navy-100/80">{user.email}</p>
                <p className="text-navy-100/60">{user.role === "admin" ? "Administrator" : "Mitarbeiter"}</p>
              </>
            ) : (
              <p className="text-navy-100">Anmeldung wird geprüft …</p>
            )}
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg p-2 text-navy-100 hover:bg-white/10 hover:text-white"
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
    <div className="flex min-h-screen bg-navy-50">
      <aside className="hidden bg-navy-950 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-72 lg:shrink-0">{sidebar}</aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
            aria-label="Menü schließen"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-navy-950 shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-navy-100 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-8">
          <button
            type="button"
            className="rounded-lg p-2 text-navy-900 hover:bg-navy-50 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Menü öffnen"
          >
            <IconMenu className="h-5 w-5" />
          </button>
          <p className="text-sm text-navy-700">
            <span className="hidden sm:inline">Mitarbeiterbereich / </span>
            <span className="font-semibold text-navy-900">{current?.label ?? "Dashboard"}</span>
          </p>
          <p className="ml-auto hidden text-sm text-navy-700 md:block">{today}</p>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
