// Ładowanie strony – pokazuje się od razu po kliknięciu linku, zanim serwer odda dane (wszystkie strony aplikacji).
export default function Loading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>Wczytuję stronę…</span>
    </div>
  );
}
