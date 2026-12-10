import { brandIcon } from "./brandIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Symbol beim Ablegen auf dem Home-Bildschirm (iOS); iOS rundet die Ecken selbst. */
export default function AppleIcon() {
  return brandIcon(180, 0);
}
