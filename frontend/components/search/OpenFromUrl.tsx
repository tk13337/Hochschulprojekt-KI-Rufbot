"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

function Reader({ onOpen }: { onOpen: (id: number) => void }) {
  const params = useSearchParams();
  const open = params.get("open");
  useEffect(() => {
    const id = Number(open);
    if (open && Number.isInteger(id) && id > 0) onOpen(id);
  }, [open, onOpen]);
  return null;
}

/**
 * Öffnet beim Laden den Eintrag aus `?open=<id>` (Links aus Suche und Kundenhistorie).
 * `useSearchParams` braucht in Next.js 16 eine Suspense-Grenze, damit der Rest der Seite
 * vorgerendert werden kann.
 */
export function OpenFromUrl({ onOpen }: { onOpen: (id: number) => void }) {
  return (
    <Suspense fallback={null}>
      <Reader onOpen={onOpen} />
    </Suspense>
  );
}
