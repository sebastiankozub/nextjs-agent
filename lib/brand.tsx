// Wygląd marki StepByStep (PRODUKT.md): kremowe tło, indygo, delikatny żółty akcent, granat w ciemnym motywie.
// Wspólne dla ikon (app/icon.svg, app/apple-icon.tsx, app/manifest-icon/[size]), obrazu podglądu linku
// (app/opengraph-image.tsx) i manifestu (app/manifest.ts). Tylko stałe – bez danych użytkownika.
// Te same kolory logo są w app/globals.css (--logo-*) i w app/icon.svg – zmieniasz tu, zmień i tam.
import { PRODUCT_NAME } from "./product";

export const BRAND = {
  name: PRODUCT_NAME,
  shortName: "StepByStep",
  headline: "Każdy dzień o krok dalej.",
  headlineAccent: "I widać to na wykresie.",
  lead: "Dostajesz konkretne porady, dziennik postępów i krótkie rozmowy, które pomagają utrzymać motywację.",
  description:
    "Każdy dzień o krok dalej. Konkretne porady, dziennik postępów z wykresem i krótkie rozmowy, które pomagają utrzymać motywację.",
  eyebrow: "Asystent rozwoju osobistego",
  colors: {
    cream: "#fbf7ea",
    indigo: "#4338ca",
    indigoDeep: "#2a2378",
    sun: "#f2c14e",
    navy: "#0e1730",
    ink: "#2b2414",
    muted: "#645838",
  },
} as const;

/** Kolory znaku marki: jasny = indygo jak przyciski strony powitalnej, ciemny = głębokie indygo na granacie. */
export const LOGO = {
  light: { tile: "#4338ca", steps: ["#c7c4f5", "#e9e7ff", "#f2c14e"] },
  dark: { tile: "#2a2378", steps: ["#8b85f0", "#c7c4f5", "#f2c14e"] },
} as const;

/**
 * Znak marki: trzy schodki w górę na indygo – „krok dalej” i wykres w jednym.
 * Rysowany dla ImageResponse (next/og), więc tylko proste bloki z flexboxem.
 * `size` – bok kwadratu w pikselach; `rounded` – zaokrąglenie (ikona maskowalna potrzebuje pełnego kwadratu).
 */
export function BrandMark({
  size,
  rounded = true,
  variant = "light",
}: {
  size: number;
  rounded?: boolean;
  variant?: keyof typeof LOGO;
}) {
  const u = size / 32; // jednostka siatki 32×32
  const c = LOGO[variant];
  const step = (height: number, color: string) => (
    <div style={{ width: 5 * u, height: height * u, background: color, borderRadius: 1.5 * u }} />
  );
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        gap: 2.5 * u,
        paddingBottom: 8 * u,
        background: c.tile,
        borderRadius: rounded ? 7 * u : 0,
      }}
    >
      {step(6, c.steps[0])}
      {step(10, c.steps[1])}
      {step(16, c.steps[2])}
    </div>
  );
}
