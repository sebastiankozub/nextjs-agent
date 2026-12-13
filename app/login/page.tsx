import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { safeReturnPath } from "../../lib/safe-return-path";
import { getSupabasePublicConfig } from "../../lib/supabase/supabase-config";
import ThemeToggle from "../theme-toggle";
import { PRODUCT_NAME } from "../../lib/product";
import LoginForm from "./login-form";
import BrandSteps from "../ui/brand-steps";

// Tytuł karty przeglądarki (szablon „… · StepByStep” w app/layout.tsx).
export const metadata: Metadata = { title: "Logowanie" };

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
          <ThemeToggle />
        </div>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><BrandSteps /></span>
          <div>
            <h1>{PRODUCT_NAME}</h1>
            <p className="tagline">Zaloguj się albo załóż konto – asystent zapamięta Twoje cele i postępy.</p>
          </div>
        </div>
        <LoginForm configured={configured} returnTo={returnTo} initialError={loginError} initialTab={initialTab} />
      </div>
    </main>
  );
}
