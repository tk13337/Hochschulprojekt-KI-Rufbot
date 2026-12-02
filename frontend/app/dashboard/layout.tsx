"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import { Brand } from "@/components/layout/Brand";
import { Button } from "@/components/ui";
import { LOGOUT_EVENT, apiFetch, clearToken, getToken } from "@/lib/api";
import type { User } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Übersicht" },
  { href: "/dashboard/gespraeche", label: "Gespräche" },
  { href: "/dashboard/termine", label: "Terminanfragen" },
  { href: "/dashboard/rueckrufe", label: "Rückrufwünsche" },
  { href: "/dashboard/kalender", label: "Kalender" },
  { href: "/dashboard/wissensbasis", label: "Wissensbasis" },
  { href: "/dashboard/einstellungen", label: "Einstellungen" },
];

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

  function logout() {
    clearToken();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="bg-navy-900 text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/dashboard">
            <Brand light />
          </Link>
          <button
            type="button"
            className="rounded p-2 text-navy-100 hover:bg-navy-800 lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Menü umschalten"
          >
            ☰
          </button>
        </div>
        <nav className={`${menuOpen ? "block" : "hidden"} px-3 pb-4 lg:block`}>
          <ul className="space-y-1">
            {NAV.map((item) => {
              const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm ${
                      active ? "bg-navy-800 font-medium text-white shadow-[inset_3px_0_0_var(--color-bordeaux-600)]" : "text-navy-100 hover:bg-navy-800"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 border-t border-navy-800 px-3 pt-4 text-xs text-navy-100">
            {user ? (
              <>
                <p className="font-medium text-white">{user.full_name}</p>
                <p>{user.email}</p>
                <p className="mt-1">Rolle: {user.role === "admin" ? "Administrator" : "Mitarbeiter"}</p>
              </>
            ) : (
              <p>Anmeldung wird geprüft …</p>
            )}
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" size="sm" onClick={logout}>
                Abmelden
              </Button>
              <Link href="/" className="rounded-lg px-2.5 py-1 text-xs text-navy-100 hover:bg-navy-800">
                Zur Sprachdemo
              </Link>
            </div>
          </div>
        </nav>
      </aside>
      <main className="flex-1 px-4 py-6 sm:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
