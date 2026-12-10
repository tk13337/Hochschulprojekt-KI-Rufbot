"use client";

/**
 * Wiederverwendbare UI-Bausteine im einheitlichen Design (Dunkelblau / Weiß / Bordeaux).
 */

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useId } from "react";

import type { Tone } from "@/lib/labels";

function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

// --- Button -------------------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "accent" | "danger" | "ghost";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "brand-surface bg-navy-900 text-white shadow-sm shadow-navy-900/20 hover:bg-navy-800 disabled:bg-navy-700/50",
  secondary:
    "bg-white text-navy-900 border border-navy-100 shadow-sm hover:border-navy-700/30 hover:bg-navy-50 disabled:text-navy-700/40",
  accent:
    "brand-surface bg-bordeaux-700 text-white shadow-sm shadow-bordeaux-700/30 hover:bg-bordeaux-600 disabled:bg-bordeaux-700/50",
  danger: "bg-white text-bordeaux-700 border border-bordeaux-100 hover:bg-bordeaux-50 disabled:opacity-50",
  ghost: "text-navy-800 hover:bg-navy-100 disabled:opacity-50",
};

/** Einheitlicher Knopf in den Varianten des Designs. */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3 text-base" };
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed",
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
    <section className={cx("rounded-2xl border border-navy-100 bg-white shadow-sm shadow-navy-900/[0.03]", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-navy-100 px-6 py-5">
          {title && (
            <h2 className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-navy-900">
              <span aria-hidden="true" className="h-5 w-1 rounded-full bg-bordeaux-600/80" />
              {title}
            </h2>
          )}
          {actions}
        </header>
      )}
      <div className="p-6">{children}</div>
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
        <h1 className="bg-gradient-to-r from-navy-950 via-navy-800 to-navy-700 bg-clip-text pb-1 font-display text-4xl font-extrabold tracking-tight text-transparent sm:text-[2.75rem] sm:leading-tight">
          {title}
        </h1>
        <span
          aria-hidden="true"
          className="mt-3 block h-1 w-14 rounded-full bg-gradient-to-r from-bordeaux-600 to-bordeaux-800"
        />
        {description && <p className="mt-4 text-lg leading-relaxed text-navy-700">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// --- Badge --------------------------------------------------------------------

const BADGE_TONES: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  info: "bg-navy-100 text-navy-800 ring-navy-700/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/20",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  danger: "bg-bordeaux-50 text-bordeaux-700 ring-bordeaux-600/20",
  accent: "brand-surface bg-bordeaux-700 text-white ring-bordeaux-800",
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
    danger: "border-bordeaux-100 bg-bordeaux-50 text-bordeaux-800",
    info: "border-navy-100 bg-navy-50 text-navy-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx("rounded-xl border px-4 py-3 text-sm", styles[tone])}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

/** Ladeanzeige mit Text. */
export function Loading({ text = "Wird geladen …" }: { text?: string }) {
  return (
    <p className="flex items-center justify-center gap-3 py-8 text-sm text-navy-700">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-navy-100 border-t-bordeaux-700"
      />
      {text}
    </p>
  );
}

/** Hinweis, wenn eine Liste leer ist. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-navy-700">
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-700/60"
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
  "w-full rounded-xl border border-navy-100 bg-white px-3.5 py-2.5 text-sm text-navy-950 shadow-sm shadow-navy-900/[0.02] placeholder:text-slate-400 transition focus:border-navy-700 focus:outline-none focus:ring-4 focus:ring-navy-700/10 disabled:bg-navy-50";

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
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-navy-800">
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
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#06111f]/60 p-4 backdrop-blur-sm sm:p-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "w-full animate-rise rounded-2xl bg-white shadow-2xl shadow-navy-950/30",
          wide ? "max-w-3xl" : "max-w-lg",
        )}
      >
        <header className="flex items-center justify-between border-b border-navy-100 px-6 py-4">
          <h2 id={titleId} className="font-display text-lg font-bold text-navy-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-navy-700 hover:bg-navy-50"
            aria-label="Schließen"
          >
            ✕
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 rounded-b-2xl border-t border-navy-100 bg-navy-50/60 px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

// --- Tabelle ------------------------------------------------------------------

/** Tabelle mit Kopfzeile; die Zeilen kommen als `children`. */
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="-mx-6 overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-y border-navy-100 bg-navy-50/70">
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="whitespace-nowrap px-3 py-3 text-left text-xs font-bold uppercase tracking-[0.08em] text-navy-700 first:pl-6 last:pr-6"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100 [&_td:first-child]:pl-6 [&_td:last-child]:pr-6 [&_tr]:transition-colors">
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
      <dt className="text-navy-700">{label}</dt>
      <dd className="col-span-2 text-navy-950">{children}</dd>
    </div>
  );
}
