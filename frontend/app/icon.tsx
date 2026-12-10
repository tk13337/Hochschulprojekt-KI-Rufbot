import { brandIcon } from "./brandIcon";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Tab-Symbol (Favicon). */
export default function Icon() {
  return brandIcon(64, 14);
}
