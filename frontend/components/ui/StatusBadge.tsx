import { Badge } from "@/components/ui";
import { APPOINTMENT_STATUS, CALLBACK_STATUS, CONVERSATION_STATUS } from "@/lib/labels";
import type { AppointmentStatus, CallbackStatus, ConversationStatus } from "@/lib/types";

type Props =
  | { kind: "appointment"; status: AppointmentStatus }
  | { kind: "callback"; status: CallbackStatus }
  | { kind: "conversation"; status: ConversationStatus };

/** Einheitliche Statusanzeige für Termine, Rückrufe und Gespräche. */
export function StatusBadge(props: Props) {
  const map =
    props.kind === "appointment"
      ? APPOINTMENT_STATUS[props.status]
      : props.kind === "callback"
        ? CALLBACK_STATUS[props.status]
        : CONVERSATION_STATUS[props.status];
  return <Badge tone={map?.tone ?? "neutral"}>{map?.label ?? props.status}</Badge>;
}
