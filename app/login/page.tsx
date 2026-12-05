import { redirect } from "next/navigation";
import { getSessionUser } from "../../lib/auth";
import { safeReturnPath } from "../../lib/safe-return-path";
import { getSupabasePublicConfig } from "../../lib/supabase-config";
import ThemePicker from "../theme-picker";
import LoginForm from "./login-form";

// Strona logowania (lekcja 7): konto e-mail + hasło w Supabase Auth.
// Zalogowany nie ma tu czego szukać – od razu do czatu.
export default async function LoginPage({
  searchParams,
}: {
  // powrot=<ścieżka> – dokąd ktoś chciał wejść przed zalogowaniem (dopisuje proxy.ts).
  searchParams: Promise<{ powrot?: string }>;
}) {
  const returnTo = safeReturnPath((await searchParams).powrot);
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
        <LoginForm configured={configured} returnTo={returnTo} />
      </div>
    </main>
  );
}
