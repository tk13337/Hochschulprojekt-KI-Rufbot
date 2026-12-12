import Link from "next/link";

import { customerHref } from "@/lib/links";

/** Kleiner Link „Kundenhistorie“ neben einer Telefonnummer. */
export function CustomerLink({ phone }: { phone: string | null | undefined }) {
  if (!phone) return null;
  return (
    <Link
      href={customerHref(phone)}
      className="ml-2 inline-flex items-center rounded-full bg-rust-50 px-2 py-0.5 text-xs font-medium text-rust-700 hover:bg-rust-100"
      onClick={(e) => e.stopPropagation()}
    >
      Kundenhistorie →
    </Link>
  );
}
