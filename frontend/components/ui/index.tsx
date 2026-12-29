"use client";

/**
 * Wiederverwendbare UI-Bausteine im einheitlichen Werkstatt-Design (Nachtblau / kühles Weiß / Neon-Cyan).
 */

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useId } from "react";

import type { Tone } from "@/lib/labels";

function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

// --- Button -------------------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "accent" | "danger" | "ghost";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // Haupt- und Akzentknopf gefüllt in Sand/Bronze (globals.css: .btn-solid)
  primary: "btn-solid",
  secondary:
    "bg-white text-ink-900 border border-ink-100 shadow-sm hover:border-ink-900 hover:bg-ink-900 hover:text-ink-50 disabled:text-ink-700/40",
  accent: "btn-solid",
  // Warnfarbe Rot (Sand ist die Markenfarbe und bedeutet keine Gefahr)
  danger:
    "bg-white text-red-600 border border-red-200 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-950/40",
  ghost: "text-ink-800 hover:bg-ink-100 disabled:opacity-50",
};

/** Einheitlicher Knopf in den Varianten des Designs. */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  pill = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  /** veraltet: alle Knöpfe haben jetzt dieselbe Form wie auf der Firmen-Webseite */
  pill?: boolean;
}) {
  void pill;
  const sizes = {
    sm: "px-3.5 py-1.5 text-[11px]",
    md: "px-5 py-2.5 text-xs",
    lg: "px-7 py-3.5 text-sm",
  };
  return (
    <button
      type={type}
      className={cx(
        // schmale, eckige Knöpfe in gesperrten Großbuchstaben wie auf der Webseite
        "inline-flex items-center justify-center gap-2 rounded-[2px] font-semibold uppercase tracking-[0.16em] transition duration-300 disabled:cursor-not-allowed",
        BUTTON_VARIANTS[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

// --- Card / Header ------------------------------------------------------------

/** Weißer Kasten mit Rahmen, optional mit Überschrift. */
export function Card({
  children,
  className,
  title,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  actions?: ReactNode;
}) {
  return (
    <section
      className={cx(
        // spot: leuchtender Rand folgt dem Zeiger (components/site/fx.tsx)
        "rounded-sm border border-ink-100 bg-white shadow-sm shadow-ink-900/[0.03] transition-shadow duration-500 hover:shadow-xl hover:shadow-ink-900/[0.07]",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-6 py-5 sm:px-7">
          {title && (
            <h2 className="flex items-center gap-3 font-display text-xl font-bold uppercase tracking-tight text-ink-900">
              <span aria-hidden="true" className="h-0.5 w-6 rounded-full bg-rust-600" />
              {title}
            </h2>
          )}
          {actions}
        </header>
      )}
      <div className="p-6 sm:px-7">{children}</div>
    </section>
  );
}

/** Seitenkopf mit Titel, Beschreibung und Aktionen. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl motion-safe:animate-rise">
        <p className="flex items-center gap-3 font-display text-xs font-bold uppercase tracking-[0.24em] text-rust-700">
          <span aria-hidden="true" className="h-px w-8 bg-rust-700" />
          Mitarbeiterbereich
        </p>
        <h1 className="mt-3 pb-1 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink-950 sm:text-5xl">
          {title}
        </h1>
        {description && <p className="mt-4 text-lg leading-relaxed text-ink-700">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// --- Badge --------------------------------------------------------------------

const BADGE_TONES: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  info: "bg-ink-100 text-ink-800 ring-ink-700/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/20",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  danger: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-400/30",
  accent: "brand-surface bg-rust-700 text-white ring-rust-800",
};

/** Kleines farbiges Etikett, z. B. für einen Status. */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        BADGE_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

// --- Alerts / States ----------------------------------------------------------

/** Hinweisbox für Fehler, Warnungen oder Erfolgsmeldungen. */
export function Alert({
  tone = "danger",
  children,
  title,
}: {
  tone?: "danger" | "info" | "success" | "warning";
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    danger: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
    info: "border-ink-100 bg-ink-50 text-ink-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx("rounded-sm border px-5 py-3.5 text-sm motion-safe:animate-rise", styles[tone])}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

/** Ladeanzeige mit Text. */
export function Loading({ text = "Wird geladen …" }: { text?: string }) {
  return (
    <p className="flex items-center justify-center gap-3 py-8 text-sm text-ink-700">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-ink-100 border-t-rust-700"
      />
      {text}
    </p>
  );
}

/** Hinweis, wenn eine Liste leer ist. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-ink-700">
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-50 text-ink-700/60"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 13h5l1.5 3h5L16 13h5" />
          <path d="M5.5 5h13L21 13v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6l2.5-8Z" />
        </svg>
      </span>
      <p className="max-w-sm">{children}</p>
    </div>
  );
}

// --- Formular-Bausteine -------------------------------------------------------

export const inputClass =
  "w-full rounded-sm border border-ink-100 bg-white px-4 py-2.5 text-sm text-ink-950 shadow-sm shadow-ink-900/[0.02] placeholder:text-slate-400 transition focus:border-ink-700 focus:outline-none focus:ring-4 focus:ring-ink-700/10 disabled:bg-ink-50";

/** Formularfeld mit Beschriftung und optionalem Hinweistext. */
export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink-800">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// --- Modal --------------------------------------------------------------------

/** Dialogfenster mit Titel; schließt mit Escape oder dem Schließen-Knopf. */
export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#121212]/60 p-4 backdrop-blur-sm motion-safe:animate-[fade-in_0.25s_ease-out] sm:p-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "w-full overflow-hidden rounded-sm bg-white shadow-2xl shadow-ink-950/30 motion-safe:animate-[pop-in_0.35s_cubic-bezier(0.2,0.9,0.3,1.2)]",
          wide ? "max-w-3xl" : "max-w-lg",
        )}
      >
        <header className="flex items-center justify-between border-b border-ink-100 px-7 py-5">
          <h2 id={titleId} className="font-display text-xl font-bold uppercase tracking-tight text-ink-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-700 transition duration-300 hover:rotate-90 hover:bg-ink-50"
            aria-label="Schließen"
          >
            ✕
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto px-7 py-6">{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-ink-100 bg-ink-50/60 px-7 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

// --- Tabelle ------------------------------------------------------------------

/** Tabelle mit Kopfzeile; die Zeilen kommen als `children`. */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="-mx-6 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-y border-ink-100 bg-ink-50/70">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap px-3 py-3 text-left text-xs font-bold uppercase tracking-[0.08em] text-ink-700 first:pl-6 last:pr-6"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100 [&_td:first-child]:pl-6 [&_td:last-child]:pr-6 [&_tr]:transition-colors">
          {children}
        </tbody>
      </table>
    </div>
  );
}

/** Zeile „Bezeichnung – Wert“ in Detailansichten. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-1.5 text-sm">
      <dt className="text-ink-700">{label}</dt>
      <dd className="col-span-2 text-ink-950">{children}</dd>
    </div>
  );
}
