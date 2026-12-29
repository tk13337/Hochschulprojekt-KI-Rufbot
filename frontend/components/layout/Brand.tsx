/** Wortmarke des Projekts. */
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="brand-surface flex h-9 w-9 items-center justify-center accent-fill rounded-none font-display text-sm">
        KI
      </span>
      <span className={light ? "text-white" : "text-ink-900"}>
        <span className="block font-display text-[15px] font-bold leading-tight">KI-Rufbot</span>
        <span className={`block text-[11px] leading-tight ${light ? "text-ink-100/80" : "text-ink-700"}`}>
          NordWerk Kfz-Service
        </span>
      </span>
    </span>
  );
}
