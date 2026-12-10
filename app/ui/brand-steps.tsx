// Znak marki w logo stron – te same trzy schodki co favicon (lib/brand.tsx, siatka 32×32).
// Tło indygo i zaokrąglenie daje kontener (.brand-mark, .lp-logo-mark, .admin-mark, .reel-…).
export default function BrandSteps() {
  return (
    <svg className="brand-steps" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="6" y="18" width="5" height="6" rx="1.5" fill="#c7c4f5" />
      <rect x="13.5" y="14" width="5" height="10" rx="1.5" fill="#e9e7ff" />
      <rect x="21" y="8" width="5" height="16" rx="1.5" fill="#f2c14e" />
    </svg>
  );
}
