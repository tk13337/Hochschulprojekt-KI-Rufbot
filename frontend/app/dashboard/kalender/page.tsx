import { Suspense } from "react";

import { CalendarView } from "@/components/calendar/CalendarView";
import { Loading } from "@/components/ui";

/**
 * Die Kalenderansicht nutzt das aktuelle Datum. Die Suspense-Grenze sorgt dafür,
 * dass „heute“ bei jedem Aufruf neu berechnet und nicht beim Build festgeschrieben wird.
 */
export default function CalendarPage() {
  return (
    <Suspense fallback={<Loading text="Kalender wird geladen …" />}>
      <CalendarView />
    </Suspense>
  );
}
