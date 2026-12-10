// Znak marki w logo stron – te same trzy schodki co favicon (lib/brand.tsx, siatka 32×32).
// Kolory ze zmiennych motywu (--logo-*, app/globals.css): w jasnym jak ikona jasna, w ciemnym jak ikona ciemna.
// Tło i zaokrąglenie daje kontener (.brand-mark, .lp-logo-mark, .admin-mark, .reel-mark).
export default function BrandSteps() {
  return (
    <svg className="brand-steps" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="6" y="18" width="5" height="6" rx="1.5" style={{ fill: "var(--logo-step-1)" }} />
      <rect x="13.5" y="14" width="5" height="10" rx="1.5" style={{ fill: "var(--logo-step-2)" }} />
      <rect x="21" y="8" width="5" height="16" rx="1.5" style={{ fill: "var(--logo-step-3)" }} />
    </svg>
  );
}
