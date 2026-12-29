"use client";

/**
 * Bausteine für die Scroll-Animationen der Webseite (ohne zusätzliche Bibliothek).
 *
 * - `Reveal` blendet Inhalte sanft ein, sobald sie ins Bild scrollen.
 * - `Scene` ist eine Szene über die ganze Bildschirmhöhe: Das Foto bleibt beim Scrollen stehen,
 *   zoomt langsam heran, der Text blendet ein und am Ende wieder aus – wie ein Filmschnitt.
 *
 * Der Scroll-Fortschritt wird als CSS-Variable `--p` (0 bis 1) gesetzt, React rendert dabei nicht neu.
 * Wer im System „Bewegung reduzieren“ eingestellt hat, sieht alle Inhalte sofort und ohne Bewegung.
 */

import Image from "next/image";
import {
  type CSSProperties,
  type ElementType,
  Fragment,
  type ReactNode,
  isValidElement,
  useEffect,
  useRef,
} from "react";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/** Setzt `--p` auf dem Element: 0 = Element taucht unten auf, 1 = Element hat den Bildschirm oben verlassen. */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - rect.top) / (rect.height + vh)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

/** Blendet den Inhalt beim Hineinscrollen ein (von unten, leicht verzögert über `delay` in ms). */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Ohne IntersectionObserver (z. B. in Tests) oder bei reduzierter Bewegung: sofort sichtbar
    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
      el.dataset.visible = "true";
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/**
 * Szene über die volle Bildschirmhöhe mit stehendem Foto.
 * `first` lädt das Foto bevorzugt und zeigt einen Scroll-Hinweis; `last` blendet am Ende nicht aus.
 */
export function Scene({
  image,
  alt,
  children,
  first = false,
  last = false,
  align = "left",
  label,
}: {
  image: string;
  alt: string;
  children: ReactNode;
  first?: boolean;
  last?: boolean;
  align?: "left" | "center";
  label?: string;
}) {
  const ref = useScrollProgress<HTMLElement>();
  return (
    <section
      ref={ref}
      aria-label={label}
      className={`scene brand-surface brand-deep relative ${last ? "scene-last h-[150vh]" : "h-[180vh]"} ${first ? "scene-first" : ""}`}
    >
      <div className="scene-frame sticky top-0 flex h-svh items-end overflow-hidden bg-ink-950 pb-[12vh] sm:items-center sm:pb-0 sm:pt-16">
        <Image src={image} alt={alt} fill priority={first} sizes="100vw" className="scene-image object-cover" />
        <div aria-hidden="true" className="photo-tone" />
        <div aria-hidden="true" className="scene-shade absolute inset-0" />
        <div aria-hidden="true" className="scene-fade pointer-events-none absolute inset-0 bg-ink-950" />
        <div
          className={`scene-content relative mx-auto w-full max-w-6xl px-4 sm:px-8 ${
            align === "center" ? "text-center" : ""
          }`}
        >
          {children}
        </div>
        {first && (
          <span aria-hidden="true" className="scene-hint absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80">
            <span className="block h-10 w-6 rounded-full border-2 border-current">
              <span className="mx-auto mt-2 block h-2 w-1 rounded-full bg-current" />
            </span>
          </span>
        )}
      </div>
    </section>
  );
}

/**
 * Zahl, die beim Erscheinen von der vorigen Zahl (anfangs 0) hochzählt – für Kennzahlen im Dashboard.
 * Angezeigt wird immer der echte Wert; die Animation ändert nur kurz den Text derselben Textstelle.
 * Ohne IntersectionObserver (Tests) oder bei „Bewegung reduzieren“ steht die Zahl sofort da.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  useEffect(() => {
    const node = ref.current?.firstChild;
    const start = from.current;
    from.current = value;
    if (!node || start === value || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) return;
    const duration = Math.min(1200, 500 + Math.abs(value - start) * 40);
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      node.nodeValue = String(Math.round(start + (value - start) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.nodeValue = String(value);
    };
  }, [value]);
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}

/**
 * Zerlegt eine Überschrift in Wörter, die nacheinander aufsteigen. Hervorhebungen (z. B.
 * `<span className="accent-text">`) behalten ihre Klasse an jedem Wort; Zeilenumbrüche bleiben erhalten.
 * Der Text bleibt normaler Text (Screenreader und Suche lesen ihn unverändert).
 */
export function SplitWords({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
      el.dataset.visible = "true";
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let index = 0;
  const walk = (node: ReactNode, className?: string): ReactNode => {
    if (typeof node === "string") {
      return node.split(/(\s+)/).map((part, k) =>
        !part || /^\s+$/.test(part) ? (
          part
        ) : (
          <span key={k} className={`split-word ${className ?? ""}`} style={{ "--w": index++ } as CSSProperties}>
            {part}
          </span>
        ),
      );
    }
    if (Array.isArray(node)) return node.map((n, k) => <Fragment key={k}>{walk(n, className)}</Fragment>);
    if (isValidElement(node)) {
      if (node.type === "br") return node;
      const props = node.props as { className?: string; children?: ReactNode };
      return walk(props.children, props.className);
    }
    return node;
  };

  return (
    <span ref={ref} className="split">
      {walk(children)}
    </span>
  );
}
