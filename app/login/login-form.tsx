"use client";

import { useState, type FormEvent } from "react";
import { AUTH_NOT_CONFIGURED } from "../../lib/supabase/supabase-config";
import { getSupabaseBrowserClient } from "../../lib/supabase/supabase-browser";
import { safeReturnPath } from "../../lib/safe-return-path";

type Tab = "login" | "signup";
const MIN_PASSWORD = 8;

// Komunikaty Supabase Auth → po polsku. Kody: https://supabase.com/docs/guides/auth/debugging/error-codes
function polishError(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Nieprawidłowy e-mail lub hasło.";
    case "user_already_exists":
    case "email_exists":
      return "Konto z tym adresem już istnieje. Przejdź do zakładki „Zaloguj się”.";
    case "weak_password":
      return `Hasło jest za słabe – użyj co najmniej ${MIN_PASSWORD} znaków.`;
    case "email_address_invalid":
    case "validation_failed":
      return "Nieprawidłowy adres e-mail.";
    case "email_not_confirmed":
      return "Adres e-mail nie jest potwierdzony. Sprawdź skrzynkę.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.";
    case "signup_disabled":
    case "email_provider_disabled":
      return "Zakładanie kont e-mailem jest wyłączone.";
  }
  const message = error.message ?? "";
  if (/invalid login credentials/i.test(message)) return "Nieprawidłowy e-mail lub hasło.";
  if (/already registered/i.test(message)) return "Konto z tym adresem już istnieje. Przejdź do zakładki „Zaloguj się”.";
  return "Nie udało się. Spróbuj ponownie za chwilę.";
}

export default function LoginForm({
  configured,
  returnTo,
  initialError = null,
  initialTab = "login",
}: {
  configured: boolean;
  returnTo: string;
  /** Komunikat po nieudanym logowaniu przez Google (z /auth/callback). */
  initialError?: string | null;
  /** Lekcja 11: zakładka na start („Zacznij za darmo” otwiera rejestrację). */
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!configured) {
    return (
      <p className="error" role="alert">
        {process.env.NODE_ENV === "development" ? AUTH_NOT_CONFIGURED : "Logowanie nie jest jeszcze skonfigurowane. Spróbuj później."}
      </p>
    );
  }

  function switchTab(next: Tab) {
    setTab(next);
    setError(null);
    setInfo(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (tab === "signup" && password.length < MIN_PASSWORD) {
      setError(`Hasło jest za krótkie – minimum ${MIN_PASSWORD} znaków.`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(AUTH_NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    try {
      const result =
        tab === "login"
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({ email: email.trim(), password });
      if (result.error) {
        setError(polishError(result.error));
        setBusy(false);
        return;
      }
      if (!result.data.session) {
        // Rejestracja bez sesji = w Supabase włączone potwierdzanie e-maila.
        setInfo("Konto założone, ale wymaga potwierdzenia e-mailem. Na kursie wyłącz „Confirm email” w Supabase.");
        setBusy(false);
        return;
      }
      // Pełne przeładowanie: serwer od razu widzi nowe ciasteczka sesji.
      // Powrót tam, dokąd ktoś chciał wejść (adres sprawdzony jeszcze raz – tylko wewnątrz aplikacji).
      // replace: strona logowania nie zostaje w historii. Przycisk zostaje zablokowany do zmiany strony.
      window.location.replace(safeReturnPath(returnTo));
    } catch {
      setError("Brak połączenia z serwerem logowania. Sprawdź internet i spróbuj ponownie.");
      setBusy(false);
    }
  }

  return (
    <>
      <nav className="modes login-tabs" aria-label="Logowanie">
        <button type="button" className={tab === "login" ? "active" : ""} onClick={() => switchTab("login")} disabled={busy}>
          Zaloguj się
        </button>
        <button type="button" className={tab === "signup" ? "active" : ""} onClick={() => switchTab("signup")} disabled={busy}>
          Załóż konto
        </button>
      </nav>
      <form className="composer" onSubmit={onSubmit}>
        <input
          type="email"
          name="email"
          placeholder="E-mail"
          required
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
        />
        <input
          type="password"
          name="password"
          placeholder={tab === "signup" ? `Hasło (min. ${MIN_PASSWORD} znaków)` : "Hasło"}
          required
          autoComplete={tab === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
        />
        <button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? "Chwileczkę…" : tab === "login" ? "Zaloguj się" : "Załóż konto"}
        </button>
      </form>
      {/* Logowanie przez Google: zwykły formularz → serwer (/auth/google) startuje przepływ PKCE. */}
      <form action="/auth/google" method="post" className="google-form" onSubmit={() => setBusy(true)}>
        <input type="hidden" name="powrot" value={safeReturnPath(returnTo)} />
        <button type="submit" className="secondary google-button" disabled={busy}>
          <span aria-hidden="true" className="google-g">G</span> Zaloguj przez Google
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {info && <p className="tagline" role="status">{info}</p>}
    </>
  );
}
