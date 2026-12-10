/** Wortmarke des Projekts. */
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="brand-surface flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-bordeaux-600 to-bordeaux-800 font-display text-sm font-extrabold text-white shadow-md shadow-bordeaux-900/30">
        KI
      </span>
      <span className={light ? "text-white" : "text-navy-900"}>
        <span className="block font-display text-[15px] font-bold leading-tight">KI-Rufbot</span>
        <span className={`block text-[11px] leading-tight ${light ? "text-navy-100/80" : "text-navy-700"}`}>
          NordWerk Kfz-Service
        </span>
      </span>
    </span>
  );
}
