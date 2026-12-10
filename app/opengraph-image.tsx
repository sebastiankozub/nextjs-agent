import { ImageResponse } from "next/og";
import { BRAND, BrandMark } from "../lib/brand";

// Obraz podglądu linku (Messenger, Slack, LinkedIn…) w stylu strony powitalnej: krem, indygo, żółta poświata.
// Pełny adres obrazka składa Next.js z metadataBase (NEXT_PUBLIC_SITE_URL) ustawionego w app/layout.tsx.
export const alt = `${BRAND.name} – ${BRAND.headline} ${BRAND.headlineAccent}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = BRAND.colors;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: C.cream,
          backgroundImage:
            "radial-gradient(circle at 6% 0%, rgba(242,193,78,0.45), rgba(242,193,78,0) 45%), radial-gradient(circle at 100% 10%, rgba(165,180,252,0.45), rgba(165,180,252,0) 45%)",
          color: C.ink,
        }}
      >
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <BrandMark size={56} />
          <span style={{ fontSize: 34, letterSpacing: -0.5 }}>{BRAND.name}</span>
        </div>

        {/* Hasło */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
          <div style={{ fontSize: 70, lineHeight: 1.08, letterSpacing: -2 }}>{BRAND.headline}</div>
          <div style={{ fontSize: 70, lineHeight: 1.08, letterSpacing: -2, color: C.indigo }}>{BRAND.headlineAccent}</div>
          <div style={{ marginTop: 28, maxWidth: 860, fontSize: 30, lineHeight: 1.35, color: C.muted }}>{BRAND.lead}</div>
        </div>

        {/* Dół: żółta kreska akcentu i rosnący wykres */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ width: 120, height: 8, borderRadius: 4, background: C.sun }} />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
            {[40, 64, 88, 120, 160].map((h, i) => (
              <div
                key={h}
                style={{ width: 36, height: h, borderRadius: 8, background: i === 4 ? C.sun : C.indigo, opacity: i === 4 ? 1 : 0.35 + i * 0.15 }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
