// Wygląd marki StepByStep (PRODUKT.md): kremowe tło, indygo, delikatny żółty akcent, granat w ciemnym motywie.
// Wspólne dla ikony (app/icon.tsx, app/apple-icon.tsx), obrazu podglądu linku (app/opengraph-image.tsx)
// i manifestu (app/manifest.ts). Tylko stałe – bez danych użytkownika.
import { PRODUCT_NAME } from "./product";

export const BRAND = {
  name: PRODUCT_NAME,
  shortName: "StepByStep",
  headline: "Każdy dzień o krok dalej.",
  headlineAccent: "I widać to na wykresie.",
  lead: "Dostajesz konkretne porady, dziennik postępów i krótkie rozmowy, które pomagają utrzymać motywację.",
  description:
    "Każdy dzień o krok dalej. Konkretne porady, dziennik postępów z wykresem i krótkie rozmowy, które pomagają utrzymać motywację.",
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

/**
 * Znak marki: trzy schodki w górę na indygo – „krok dalej” i wykres w jednym.
 * Rysowany dla ImageResponse (next/og), więc tylko proste bloki z flexboxem.
 * `size` – bok kwadratu w pikselach; `rounded` – zaokrąglenie (ikona maskowalna potrzebuje pełnego kwadratu).
 */
export function BrandMark({ size, rounded = true }: { size: number; rounded?: boolean }) {
  const u = size / 32; // jednostka siatki 32×32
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
        background: BRAND.colors.indigo,
        borderRadius: rounded ? 7 * u : 0,
      }}
    >
      {step(6, "#c7c4f5")}
      {step(10, "#e9e7ff")}
      {step(16, BRAND.colors.sun)}
    </div>
  );
}
