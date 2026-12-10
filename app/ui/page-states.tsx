import Link from "next/link";

// Wspólne stany stron (przegląd przed premierą): pusto – co zrobić dalej; błąd – zwykłym językiem.
// Same teksty i linki – bez danych i bez logiki. Wygląd: .empty-state i .page-error w app/globals.css.

type Action = { href: string; label: string };

export function EmptyState({ title, children, action }: { title: string; children: React.ReactNode; action?: Action }) {
  return (
    <section className="empty-state">
      <h2>{title}</h2>
      <p>{children}</p>
      {action && (
        <Link href={action.href} className="nav-link">
          {action.label}
        </Link>
      )}
    </section>
  );
}

export function PageError({
  title = "Nie udało się wczytać danych",
  message,
  action = { href: "/", label: "Wróć do czatu" },
}: {
  title?: string;
  message: string;
  action?: Action | null;
}) {
  return (
    <div className="page-error" role="alert">
      <strong>{title}</strong>
      <p>{message}</p>
      {action && (
        <div className="page-error-actions">
          <Link href={action.href} className="nav-link">
            {action.label}
          </Link>
        </div>
      )}
    </div>
  );
}
