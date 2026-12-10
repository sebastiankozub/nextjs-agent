"use client";

import Link from "next/link";

// Nieoczekiwany błąd strony – zwykłym językiem, bez szczegółów technicznych (te zostają w logach serwera).
export default function PageCrash({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page-message">
      <div className="page-message-card" role="alert">
        <h1>Coś poszło nie tak</h1>
        <p>Nie udało się wyświetlić tej strony. Spróbuj ponownie za chwilę – Twoje dane są bezpieczne.</p>
        <div className="page-error-actions">
          <button type="button" onClick={() => reset()}>
            Spróbuj ponownie
          </button>
          <Link href="/" className="nav-link">
            Wróć na stronę główną
          </Link>
        </div>
      </div>
    </main>
  );
}
