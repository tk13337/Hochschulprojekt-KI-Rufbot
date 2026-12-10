/** Kundennummer als kleines Etikett, z. B. „K-10001“ (US-32). */
export function CustomerNumber({ value }: { value: string | null | undefined }) {
  if (!value) return null;
  return (
    <span
      className="inline-flex items-center rounded-md bg-navy-50 px-1.5 py-0.5 font-mono text-xs font-semibold tracking-tight text-navy-800 ring-1 ring-inset ring-navy-100"
      title="Kundennummer"
    >
      {value}
    </span>
  );
}
