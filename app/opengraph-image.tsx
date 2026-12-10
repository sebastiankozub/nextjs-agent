import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND, BrandMark } from "../lib/brand";

// Obraz podglądu linku (Messenger, Slack, LinkedIn…) – jak góra strony powitalnej: krem z żółtą i indygo poświatą,
// małe „Asystent rozwoju osobistego”, hasło krojem Fraunces (druga linijka kursywą w indygo).
// Pełny adres obrazka składa Next.js z metadataBase (NEXT_PUBLIC_SITE_URL) ustawionego w app/layout.tsx.
// Kroje: app/fonts/ (Fraunces z Google Fonts, licencja OFL, ma polskie znaki).
export const alt = `${BRAND.name} – ${BRAND.headline} ${BRAND.headlineAccent}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = BRAND.colors;

export default async function OpengraphImage() {
  const fonts = join(process.cwd(), "app", "fonts");
  const [semiBold, mediumItalic, sans] = await Promise.all([
    readFile(join(fonts, "Fraunces-SemiBold.ttf")),
    readFile(join(fonts, "Fraunces-MediumItalic.ttf")),
    // Krój bezszeryfowy dołączony do Next.js (ten sam, którego generator używa domyślnie) – nazwa i nadtytuł.
    readFile(join(process.cwd(), "node_modules", "next", "dist", "compiled", "@vercel", "og", "Geist-Regular.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 80px 64px",
          background: C.cream,
          // Poświaty jak kule na stronie powitalnej: żółta z lewej u góry, indygo z prawej.
          backgroundImage:
            "radial-gradient(circle at 8% 0%, rgba(242,193,78,0.55), rgba(242,193,78,0) 42%), radial-gradient(circle at 96% 30%, rgba(99,102,241,0.30), rgba(99,102,241,0) 40%), radial-gradient(circle at 60% 120%, rgba(242,193,78,0.25), rgba(242,193,78,0) 40%)",
          color: C.ink,
          fontFamily: "Geist",
        }}
      >
        {/* Logo jak pasek strony powitalnej */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <BrandMark size={52} />
          <span style={{ fontSize: 32, letterSpacing: -0.5 }}>{BRAND.name}</span>
        </div>

        {/* Hasło strony powitalnej */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: C.indigo, marginBottom: 22 }}>
            {BRAND.eyebrow.toLocaleUpperCase("pl-PL")}
          </div>
          <div style={{ fontFamily: "Fraunces", fontWeight: 600, fontSize: 80, lineHeight: 1.05, letterSpacing: -2.5 }}>
            {BRAND.headline}
          </div>
          <div
            style={{
              fontFamily: "Fraunces",
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: 80,
              lineHeight: 1.1,
              letterSpacing: -2.5,
              color: C.indigo,
            }}
          >
            {BRAND.headlineAccent}
          </div>
        </div>

        {/* Dół: żółta kreska akcentu i rosnący wykres (jak kafelek „Postępy na wykresie”) */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ width: 140, height: 8, borderRadius: 4, background: C.sun }} />
          <svg width="312" height="90" viewBox="0 -2 250 72">
            <path d="M0 64 L40 58 L80 52 L120 42 L160 36 L200 20 L236 8" fill="none" stroke={C.indigo} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="236" cy="8" r="7" fill={C.sun} />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: sans, weight: 400, style: "normal" },
        { name: "Fraunces", data: semiBold, weight: 600, style: "normal" },
        { name: "Fraunces", data: mediumItalic, weight: 500, style: "italic" },
      ],
    },
  );
}
