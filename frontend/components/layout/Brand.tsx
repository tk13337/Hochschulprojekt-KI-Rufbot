/** Wortmarke des Projekts. */
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bordeaux-700 text-sm font-bold text-white">
        KI
      </span>
      <span className={light ? "text-white" : "text-navy-900"}>
        <span className="block text-sm font-semibold leading-tight">KI-Rufbot</span>
        <span className={`block text-[11px] leading-tight ${light ? "text-navy-100" : "text-navy-700"}`}>
          NordWerk Kfz-Service · Demo
        </span>
      </span>
    </span>
  );
}
