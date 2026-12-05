"use client";

import { useState, type FormEvent } from "react";

// Przycisk „Wyloguj” (lekcja 7, W1 standard).
// Po wylogowaniu pełne przejście na /login przez location.replace: znika cały stan React (rozmowa,
// historia, profil), a strona czatu zostaje ZASTĄPIONA w historii przeglądarki – „Wstecz” jej nie pokaże.
// Bez JavaScriptu działa zwykły formularz (POST /api/logout → /login).
export default function LogoutButton() {
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await fetch("/api/logout", { method: "POST", redirect: "manual", cache: "no-store" });
    } finally {
      window.location.replace("/login");
    }
  }

  return (
    <form action="/api/logout" method="post" onSubmit={onSubmit}>
      <button type="submit" className="logout" disabled={busy}>
        {busy ? "Chwileczkę…" : "Wyloguj"}
      </button>
    </form>
  );
}
