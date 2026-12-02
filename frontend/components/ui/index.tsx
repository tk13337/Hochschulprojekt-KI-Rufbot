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
  primary: "bg-navy-900 text-white hover:bg-navy-800 disabled:bg-navy-700/50",
  secondary: "bg-white text-navy-900 border border-navy-100 hover:bg-navy-50 disabled:text-navy-700/40",
  accent: "bg-bordeaux-700 text-white hover:bg-bordeaux-600 disabled:bg-bordeaux-700/50",
  danger: "bg-white text-bordeaux-700 border border-bordeaux-100 hover:bg-bordeaux-50 disabled:opacity-50",
  ghost: "text-navy-800 hover:bg-navy-100 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "px-2.5 py-1 text-xs", md: "px-4 py-2 text-sm", lg: "px-6 py-3 text-base" };
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed",
        BUTTON_VARIANTS[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

// --- Card / Header ------------------------------------------------------------

export function Card({ children, className, title, actions }: {
  children: ReactNode;
  className?: string;
  title?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cx("rounded-xl border border-navy-100 bg-white shadow-sm", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-navy-100 px-5 py-3">
          {title && <h2 className="text-sm font-semibold text-navy-900">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-navy-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-navy-700">{description}</p>}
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
  accent: "bg-bordeaux-700 text-white ring-bordeaux-800",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        BADGE_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

// --- Alerts / States ----------------------------------------------------------

export function Alert({ tone = "danger", children, title }: {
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
    <div role={tone === "danger" ? "alert" : "status"} className={cx("rounded-lg border px-4 py-3 text-sm", styles[tone])}>
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

export function Loading({ text = "Wird geladen …" }: { text?: string }) {
  return <p className="py-6 text-center text-sm text-navy-700">{text}</p>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-navy-700">{children}</p>;
}

// --- Formular-Bausteine -------------------------------------------------------

export const inputClass =
  "w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none disabled:bg-navy-50";

export function Field({ label, hint, children, htmlFor }: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-xs font-medium text-navy-800">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// --- Modal --------------------------------------------------------------------

export function Modal({ title, onClose, children, footer, wide }: {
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
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/50 p-4 sm:p-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx("w-full rounded-xl bg-white shadow-xl", wide ? "max-w-3xl" : "max-w-lg")}
      >
        <header className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
          <h2 id={titleId} className="text-base font-semibold text-navy-900">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-navy-700 hover:bg-navy-100" aria-label="Schließen">
            ✕
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-navy-100 px-5 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

// --- Tabelle ------------------------------------------------------------------

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-navy-100 text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-navy-700">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">{children}</tbody>
      </table>
    </div>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-1.5 text-sm">
      <dt className="text-navy-700">{label}</dt>
      <dd className="col-span-2 text-navy-950">{children}</dd>
    </div>
  );
}
