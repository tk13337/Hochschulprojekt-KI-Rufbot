import { ImageResponse } from "next/og";

/**
 * Tab-Symbol und App-Symbol im Stil des Dashboard-Logos (components/layout/Brand.tsx):
 * „KI“ in Weiß auf bordeauxrotem Verlauf mit abgerundeten Ecken. Wird beim Build als PNG erzeugt.
 * Die Buchstaben sind als Formen gezeichnet, weil der Bildgenerator keine fette Schrift mitbringt.
 */
export function brandIcon(size: number, radius: number) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        borderRadius: radius,
        background: "linear-gradient(135deg, #8e2a37 0%, #5e1520 100%)",
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100">
        <g fill="#ffffff">
          {/* K */}
          <rect x="25" y="31" width="10" height="38" />
          <polygon points="34,47 50,31 62,31 41,52" />
          <polygon points="39,47 47,41 63,69 51,69" />
          {/* I */}
          <rect x="66" y="31" width="10" height="38" />
        </g>
      </svg>
    </div>,
    { width: size, height: size },
  );
}
