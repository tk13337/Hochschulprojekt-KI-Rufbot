/**
 * Eigene Illustrationen der Firmen-Webseite (SVG, Farbwelt Anthrazit/Signalorange).
 * Keine Fotos: Das Unternehmen ist fiktiv, Illustrationen täuschen keine echte Werkstatt vor
 * und haben keine Lizenzfragen. Vektorgrafiken sind auf jedem Bildschirm scharf.
 */

import type { ReactNode } from "react";

import type { IllustrationKind } from "@/lib/services";

const C = {
  n9: "#23272a",
  n7: "#3d4348",
  n5: "#6b7278",
  n3: "#a9a59d",
  n2: "#d3cec5",
  n1: "#e4e0d8",
  n0: "#f5f2ec",
  b7: "#b5440f",
  b5: "#d0601f",
  b3: "#eca172",
  b1: "#f8dcc8",
  w: "#ffffff",
};

/** Seitenansicht eines Autos, ca. 112 × 54 Einheiten (x 16–128, y 45–99). */
function Car({ x = 0, y = 0, s = 1, body = C.n7 }: { x?: number; y?: number; s?: number; body?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M18 72 C18 66 22 64 28 63 L40 50 C44 46 48 45 54 45 L82 45 C88 45 92 47 96 51 L106 62 L118 64 C125 65 128 68 128 74 L128 82 C128 85 126 87 123 87 L21 87 C19 87 18 85 18 83 Z"
        fill={body}
      />
      <path d="M42 60 L47 52 Q49 49 53 49 L64 49 L64 60 Z" fill={C.n1} />
      <path d="M68 49 L82 49 Q86 49 89 52 L97 60 L68 60 Z" fill={C.n1} />
      <path d="M66 63 L66 84" stroke={C.n9} strokeOpacity="0.25" strokeWidth="1.5" />
      <rect x="55" y="67" width="7" height="2" rx="1" fill={C.n1} opacity="0.8" />
      <rect x="121" y="67" width="6" height="4" rx="1.5" fill={C.w} />
      <rect x="18" y="67" width="4" height="4" rx="1" fill={C.b3} />
      {[42, 104].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="87" r="12" fill={C.n9} />
          <circle cx={cx} cy="87" r="5.5" fill={C.n2} />
          <circle cx={cx} cy="87" r="2" fill={C.n7} />
        </g>
      ))}
    </g>
  );
}

function Check({ x, y, s = 1, color = C.w }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M-8 0 L-2.5 5.5 L8 -6"
      fill="none"
      stroke={color}
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Bolt({ x, y, s = 1, color = C.w }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M2 -14 L-9 2 L-1 2 L-4 14 L9 -3 L1 -3 Z" fill={color} />
  );
}

function Frame({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 240 160" role="img" aria-label={label} className={className}>
      <circle cx="120" cy="78" r="64" fill={C.n1} />
      <circle cx="196" cy="30" r="5" fill={C.b3} opacity="0.6" />
      <circle cx="40" cy="44" r="3.5" fill={C.n3} />
      <ellipse cx="120" cy="138" rx="92" ry="6" fill={C.n2} />
      {children}
    </svg>
  );
}

const SCENES: Record<IllustrationKind, () => ReactNode> = {
  inspektion: () => (
    <>
      <rect x="38" y="40" width="8" height="98" rx="2" fill={C.n7} />
      <rect x="194" y="40" width="8" height="98" rx="2" fill={C.n7} />
      <rect x="38" y="104" width="164" height="6" rx="2" fill={C.n5} />
      <Car x={47} y={5} />
      <circle cx="190" cy="40" r="17" fill={C.b7} />
      <Check x={190} y={40} />
    </>
  ),
  reifen: () => (
    <>
      <circle cx="180" cy="104" r="30" fill={C.n7} />
      <circle cx="180" cy="104" r="14" fill={C.n3} />
      <circle cx="108" cy="80" r="52" fill={C.n9} />
      <circle cx="108" cy="80" r="45" fill="none" stroke={C.n7} strokeWidth="5" strokeDasharray="7 6" />
      <circle cx="108" cy="80" r="27" fill={C.n2} />
      <circle cx="108" cy="80" r="21" fill={C.n1} />
      {[0, 72, 144, 216, 288].map((a) => (
        <rect key={a} x="105.5" y="60" width="5" height="18" rx="2.5" fill={C.n3} transform={`rotate(${a} 108 80)`} />
      ))}
      <circle cx="108" cy="80" r="7" fill={C.n7} />
      <path d="M38 40 A22 22 0 0 1 72 30" fill="none" stroke={C.b7} strokeWidth="4" strokeLinecap="round" />
      <path
        d="M66 22 L74 30 L64 34"
        fill="none"
        stroke={C.b7}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  hu: () => (
    <>
      <Car x={0} y={39} s={0.95} />
      <circle cx="180" cy="58" r="34" fill={C.w} stroke={C.b7} strokeWidth="4" />
      <circle cx="180" cy="58" r="26" fill="none" stroke={C.b3} strokeWidth="2" strokeDasharray="3 4" />
      <text
        x="180"
        y="56"
        textAnchor="middle"
        fontSize="17"
        fontWeight="700"
        fill={C.n9}
        fontFamily="Arial, sans-serif"
      >
        HU
      </text>
      <Check x={180} y={70} s={0.7} color={C.b7} />
    </>
  ),
  klima: () => (
    <>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 104 80)`} stroke={C.n7} strokeWidth="6" strokeLinecap="round">
          <line x1="104" y1="38" x2="104" y2="122" />
          <path d="M92 46 L104 56 L116 46" fill="none" />
          <path d="M92 114 L104 104 L116 114" fill="none" />
        </g>
      ))}
      <circle cx="104" cy="80" r="9" fill={C.b7} />
      <path d="M150 56 C162 50 170 62 182 56" fill="none" stroke={C.n3} strokeWidth="4" strokeLinecap="round" />
      <path d="M150 74 C162 68 170 80 182 74" fill="none" stroke={C.n3} strokeWidth="4" strokeLinecap="round" />
      <rect x="192" y="38" width="16" height="70" rx="8" fill={C.w} stroke={C.n7} strokeWidth="3" />
      <rect x="197" y="70" width="6" height="40" rx="3" fill={C.b7} />
      <circle cx="200" cy="114" r="12" fill={C.b7} />
    </>
  ),
  oel: () => (
    <>
      <path d="M70 76 C50 76 44 112 62 116" fill="none" stroke={C.n9} strokeWidth="7" strokeLinecap="round" />
      <rect x="92" y="60" width="28" height="14" rx="3" fill={C.n9} />
      <path d="M146 84 L194 60 L200 67 L150 100 Z" fill={C.n7} />
      <rect x="62" y="70" width="90" height="56" rx="9" fill={C.n7} />
      <rect x="78" y="86" width="58" height="22" rx="4" fill={C.n1} />
      <text
        x="107"
        y="101"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill={C.n7}
        fontFamily="Arial, sans-serif"
      >
        5W-30
      </text>
      <path d="M200 80 C206 90 209 95 209 100 A9 9 0 0 1 191 100 C191 95 194 90 200 80 Z" fill={C.b7} />
    </>
  ),
  bremsen: () => (
    <>
      <path d="M30 60 H52 M24 80 H48 M30 100 H52" stroke={C.n3} strokeWidth="4" strokeLinecap="round" />
      <circle cx="110" cy="80" r="54" fill={C.n2} stroke={C.n5} strokeWidth="3" />
      {Array.from({ length: 10 }, (_, i) => i * 36).map((a) => (
        <circle key={a} cx="110" cy="40" r="3.5" fill={C.n5} transform={`rotate(${a} 110 80)`} />
      ))}
      <circle cx="110" cy="80" r="24" fill={C.n5} />
      <circle cx="110" cy="80" r="8" fill={C.n1} />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx="110" cy="64" r="2.6" fill={C.n1} transform={`rotate(${a} 110 80)`} />
      ))}
      <path
        d="M146 30 C166 40 178 58 178 80 C178 102 166 120 146 130 L134 112 C148 104 156 92 156 80 C156 68 148 56 134 48 Z"
        fill={C.b7}
      />
      <rect x="160" y="72" width="10" height="16" rx="3" fill={C.b3} />
    </>
  ),
  batterie: () => (
    <>
      <rect x="78" y="44" width="18" height="16" rx="3" fill={C.b7} />
      <rect x="144" y="44" width="18" height="16" rx="3" fill={C.n5} />
      <rect x="56" y="56" width="128" height="16" rx="6" fill={C.n9} />
      <rect x="60" y="68" width="120" height="62" rx="8" fill={C.n7} />
      <path d="M80 96 H96 M88 88 V104" stroke={C.w} strokeWidth="4" strokeLinecap="round" />
      <path d="M146 96 H162" stroke={C.w} strokeWidth="4" strokeLinecap="round" />
      <Bolt x={120} y={98} s={1.3} color={C.b3} />
    </>
  ),
  holbring: () => (
    <>
      <path d="M28 82 L62 54 L96 82 Z" fill={C.b7} />
      <rect x="36" y="82" width="52" height="48" fill={C.n7} />
      <rect x="56" y="104" width="13" height="26" fill={C.n1} />
      <rect x="43" y="90" width="9" height="9" fill={C.n1} />
      <path
        d="M92 134 C120 146 130 118 112 112"
        fill="none"
        stroke={C.n5}
        strokeWidth="3"
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <Car x={100} y={38} s={0.86} body={C.n5} />
      <path
        d="M206 26 A13 13 0 0 1 219 39 C219 49 206 62 206 62 C206 62 193 49 193 39 A13 13 0 0 1 206 26 Z"
        fill={C.b7}
      />
      <circle cx="206" cy="39" r="4.5" fill={C.w} />
    </>
  ),
  unfall: () => (
    <>
      <Car x={8} y={36} />
      <path
        d="M130 92 L136 100 L144 96 L140 106 L148 112 L138 114 L136 124 L130 116 L122 120 L124 110 L116 106 L126 102 Z"
        fill={C.b1}
        stroke={C.b7}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M188 30 L214 39 L214 66 C214 86 202 98 188 104 C174 98 162 86 162 66 L162 39 Z"
        fill={C.w}
        stroke={C.n7}
        strokeWidth="3"
      />
      <Check x={188} y={66} color={C.b7} />
    </>
  ),
  elektro: () => (
    <>
      <Car x={0} y={38} s={1} body={C.n5} />
      <circle cx="74" cy="62" r="15" fill={C.b7} />
      <Bolt x={74} y={62} s={0.7} />
      <path d="M196 102 C196 132 154 136 146 110" fill="none" stroke={C.n9} strokeWidth="5" strokeLinecap="round" />
      <rect x="180" y="40" width="34" height="92" rx="7" fill={C.n7} />
      <rect x="187" y="50" width="20" height="16" rx="3" fill={C.n1} />
      <Bolt x={197} y={58} s={0.4} color={C.b7} />
      <circle cx="197" cy="96" r="6" fill={C.n9} />
    </>
  ),
  allgemein: () => (
    <>
      <g transform="rotate(-40 120 80)">
        <rect x="114" y="34" width="12" height="70" rx="6" fill={C.n7} />
        <circle cx="120" cy="34" r="17" fill={C.n7} />
        <rect x="113" y="14" width="14" height="20" fill={C.n1} />
      </g>
      <g transform="rotate(40 120 80)">
        <rect x="116" y="30" width="8" height="54" rx="3" fill={C.n3} />
        <rect x="111" y="84" width="18" height="40" rx="6" fill={C.b7} />
      </g>
    </>
  ),
};

/** Zeichnung passend zur Art der Leistung; `label` dient als Alternativtext. */
export function ServiceIllustration({
  kind,
  label,
  className,
}: {
  kind: IllustrationKind;
  label: string;
  className?: string;
}) {
  return (
    <Frame label={label} className={className}>
      {SCENES[kind]()}
    </Frame>
  );
}

/** Große Grafik für den Einstieg: Auto + Smartphone mit dem KI-Assistenten im Gespräch. */
export function HeroIllustration({ className }: { className?: string }) {
  const bars = [10, 22, 34, 18, 40, 26, 14, 30, 12];
  return (
    <svg
      viewBox="0 0 480 360"
      role="img"
      aria-label="Illustration: Auto und Smartphone mit dem KI-Telefonassistenten"
      className={className}
    >
      <circle cx="230" cy="200" r="150" fill={C.n7} opacity="0.45" />
      <circle cx="420" cy="300" r="40" fill={C.b7} opacity="0.35" />
      <circle cx="70" cy="80" r="6" fill={C.b3} />
      <circle cx="110" cy="40" r="3" fill={C.n3} />
      <ellipse cx="180" cy="340" rx="160" ry="10" fill={C.n7} />
      <Car x={8} y={110} s={2.3} body={C.b7} />
      <g>
        <rect x="300" y="36" width="134" height="216" rx="22" fill={C.n9} stroke={C.n5} strokeWidth="3" />
        <rect x="310" y="54" width="114" height="182" rx="12" fill={C.n0} />
        <circle cx="330" cy="76" r="10" fill={C.b7} />
        <path d="M325 77 A5 5 0 0 1 335 77" fill="none" stroke={C.w} strokeWidth="2" />
        <text x="346" y="74" fontSize="10" fontWeight="700" fill={C.n9} fontFamily="Arial, sans-serif">
          KI-Assistent
        </text>
        <text x="346" y="86" fontSize="8" fill={C.n5} fontFamily="Arial, sans-serif">
          ● spricht mit Ihnen
        </text>
        {bars.map((h, i) => (
          <rect key={i} x={324 + i * 10} y={118 - h / 2} width="6" height={h} rx="3" fill={i % 3 === 1 ? C.b7 : C.n5} />
        ))}
        <rect x="316" y="146" width="100" height="24" rx="9" fill={C.n1} />
        <text x="323" y="162" fontSize="9" fill={C.n7} fontFamily="Arial, sans-serif">
          Termin für Inspektion?
        </text>
        <rect x="318" y="178" width="100" height="24" rx="9" fill={C.b7} />
        <text x="327" y="194" fontSize="9" fill={C.w} fontFamily="Arial, sans-serif">
          Gern! Wann passt es?
        </text>
        <circle cx="367" cy="222" r="9" fill="#16a34a" />
        <path d="M362 222 L372 222" stroke={C.w} strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M282 92 C290 84 290 72 282 64" fill="none" stroke={C.n3} strokeWidth="3" strokeLinecap="round" />
      <path
        d="M270 100 C284 86 284 70 270 56"
        fill="none"
        stroke={C.n3}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

/** Stilisierte Karte – bewusst keine echte Karte, da die Adresse fiktiv ist. */
export function MapIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 200"
      role="img"
      aria-label="Stilisierte Karte mit Standort der Werkstatt"
      className={className}
    >
      <rect width="320" height="200" rx="14" fill={C.n1} />
      <rect x="20" y="96" width="62" height="40" rx="8" fill={C.n2} />
      <rect x="250" y="20" width="52" height="56" rx="8" fill={C.n2} />
      <path d="M0 64 H320 M0 150 H320 M96 0 V200 M232 0 V200" stroke={C.w} strokeWidth="14" />
      <path d="M0 196 L140 64" stroke={C.w} strokeWidth="9" />
      <path d="M0 64 H320 M96 0 V200" stroke={C.n2} strokeWidth="1" strokeDasharray="6 6" />
      <rect x="182" y="104" width="22" height="22" rx="4" fill={C.n7} />
      <text
        x="193"
        y="120"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill={C.w}
        fontFamily="Arial, sans-serif"
      >
        P
      </text>
      <path
        d="M160 52 A18 18 0 0 1 178 70 C178 84 160 102 160 102 C160 102 142 84 142 70 A18 18 0 0 1 160 52 Z"
        fill={C.b7}
      />
      <circle cx="160" cy="70" r="6.5" fill={C.w} />
    </svg>
  );
}

// Icons liegen in components/ui/icons.tsx (gemeinsam mit dem Dashboard)
export * from "@/components/ui/icons";
