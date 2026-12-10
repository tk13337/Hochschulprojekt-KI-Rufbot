"use client";

import { useSyncExternalStore } from "react";

import { IconMoon, IconSun } from "@/components/ui/icons";
import { getServerTheme, getTheme, setTheme, subscribeTheme } from "@/lib/theme";

/** Schalter zwischen hellem und dunklem Modus (Kopfzeile von Webseite und Dashboard, Login). */
export function ThemeToggle({ className = "text-navy-800 hover:bg-navy-50" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label="Dunkler Modus"
      aria-pressed={dark}
      title={dark ? "Hellen Modus einschalten" : "Dunklen Modus einschalten"}
      className={`rounded-xl p-2.5 ${className}`}
    >
      {dark ? <IconSun className="h-5 w-5" /> : <IconMoon className="h-5 w-5" />}
    </button>
  );
}
