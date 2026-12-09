import { StatusBadge } from "@/components/ui/StatusBadge";
import type {
  AppointmentStatus,
  CallbackStatus,
  ConversationStatus,
  SearchHit,
} from "@/lib/types";

/** Status-Etikett passend zur Art des Treffers. */
export function HitBadge({ hit }: { hit: SearchHit }) {
  if (hit.kind === "appointment")
    return (
      <StatusBadge
        kind="appointment"
        status={hit.status as AppointmentStatus}
      />
    );
  if (hit.kind === "callback")
    return (
      <StatusBadge kind="callback" status={hit.status as CallbackStatus} />
    );
  return (
    <StatusBadge
      kind="conversation"
      status={hit.status as ConversationStatus}
    />
  );
}
