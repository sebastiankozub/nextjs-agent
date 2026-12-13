import { NextResponse } from "next/server";
import { requestOrigin } from "../../../lib/request-origin";
import { safeReturnPath } from "../../../lib/safe-return-path";
import { firstName, googleFullName } from "../../../lib/auth";
import { fillProfileNameIfEmpty } from "../../../lib/profile";
import { createSupabaseServerClient } from "../../../lib/supabase/supabase-server";

// Powrót z Google (lekcja 7, W3): Supabase odsyła tu z jednorazowym kodem (?code=…).
// Serwer wymienia kod na sesję (ciasteczka) i przenosi do czatu albo na zapamiętaną stronę.
// Błąd lub anulowanie → /login z komunikatem po polsku (szczegóły tylko w terminalu).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = requestOrigin(req);
  const returnTo = safeReturnPath(url.searchParams.get("powrot"));
  const toLogin = (reason: string) => {
    const target = new URL("/login", origin);
    target.searchParams.set("blad", reason);
    if (returnTo !== "/") target.searchParams.set("powrot", returnTo);
    return NextResponse.redirect(target);
  };

  // Google/Supabase zgłasza błąd w adresie, np. error=access_denied po kliknięciu „Anuluj”.
  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    console.error("[auth/callback]", oauthError, url.searchParams.get("error_code") ?? "");
    return toLogin(oauthError === "access_denied" ? "google-anulowane" : "google");
  }

  const code = url.searchParams.get("code");
  if (!code) return toLogin("google");

  const supabase = await createSupabaseServerClient();
  if (!supabase) return toLogin("konfiguracja");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("[auth/callback] wymiana kodu:", error.code ?? "", error.message);
    return toLogin("google");
  }
  // Profil bez imienia → imię z konta Google (agent wita po imieniu już w pierwszej rozmowie).
  // Ten sam klient ma już nową sesję, więc zapis idzie „jako ta osoba” (RLS). Błąd nie blokuje logowania.
  await fillProfileNameIfEmpty(supabase, firstName(googleFullName(data.user?.user_metadata)));
  const response = NextResponse.redirect(new URL(returnTo, origin));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
