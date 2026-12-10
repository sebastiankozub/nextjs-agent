import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { safeReturnPath } from "../../lib/safe-return-path";
import { getSupabasePublicConfig } from "../../lib/supabase-config";
import ThemePicker from "../theme-picker";
import LoginForm from "./login-form";

const LOGIN_ERRORS: Record<string, string> = {
  google: "Nie udało się zalogować przez Google. Spróbuj ponownie albo zaloguj się e-mailem.",
  "google-anulowane": "Logowanie przez Google zostało anulowane.",
  konfiguracja: "Logowanie nie jest jeszcze skonfigurowane. Spróbuj później.",
};

// Strona logowania (lekcja 7): konto e-mail + hasło albo konto Google (Supabase Auth).
// Zalogowany nie ma tu czego szukać – od razu do czatu.
export default async function LoginPage({
  searchParams,
}: {
  // powrot=<ścieżka> – dokąd ktoś chciał wejść przed zalogowaniem (dopisuje proxy.ts).
  // blad=<kod> – nieudane logowanie przez Google (ustawia /auth/callback).
  // tryb=rejestracja – od razu zakładka „Załóż konto” (przycisk „Zacznij za darmo” na stronie powitalnej).
  searchParams: Promise<{ powrot?: string; blad?: string; tryb?: string }>;
}) {
  const params = await searchParams;
  const initialTab = params.tryb === "rejestracja" ? "signup" : "login";
  const returnTo = safeReturnPath(params.powrot);
  const loginError = params.blad ? (LOGIN_ERRORS[params.blad] ?? LOGIN_ERRORS.google) : null;
  if (await getSessionUser()) redirect(returnTo);
  const configured = getSupabasePublicConfig() !== null;

  return (
    <main className="login">
      <div className="login-card">
        <div className="login-top">
          <ThemePicker />
        </div>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <div>
            <h1>Studio Nova</h1>
            <p className="tagline">Asystent obsługi klientów. Zaloguj się albo załóż konto.</p>
          </div>
        </div>
        <LoginForm configured={configured} returnTo={returnTo} initialError={loginError} initialTab={initialTab} />
      </div>
    </main>
  );
}
