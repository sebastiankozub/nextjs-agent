import Link from "next/link";

// Adres, którego nie ma w aplikacji.
export default function NotFound() {
  return (
    <main className="page-message">
      <div className="page-message-card">
        <h1>Nie ma takiej strony</h1>
        <p>Ten adres jest nieaktualny albo zawiera literówkę. Wróć na stronę główną i wybierz, dokąd chcesz przejść.</p>
        <div className="page-error-actions">
          <Link href="/" className="nav-link">
            Wróć na stronę główną
          </Link>
        </div>
      </div>
    </main>
  );
}
