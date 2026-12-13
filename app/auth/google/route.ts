import { NextResponse } from "next/server";
import { requestOrigin } from "../../../lib/request-origin";
import { safeReturnPath } from "../../../lib/safe-return-path";
import { createSupabaseServerClient } from "../../../lib/supabase/supabase-server";

// Start logowania przez Google (lekcja 7, W3) – po stronie serwera, przepływ PKCE z dokumentacji Supabase.
// Serwer prosi Supabase o adres strony Google; przy okazji zapisuje w ciasteczku „code verifier”,
// bez którego /auth/callback nie wymieni kodu na sesję. Client ID i Client Secret są tylko w panelu Supabase.
export async function POST(req: Request) {
  const origin = requestOrigin(req);
  let returnTo = "/";
  try {
    const form = await req.formData();
    returnTo = safeReturnPath(form.get("powrot"));
  } catch {
    // brak formularza = powrót do czatu
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.redirect(new URL("/login?blad=konfiguracja", origin), 303);

  // Adres powrotu: callback NASZEJ aplikacji (z adresu, pod którym właśnie działa) + bezpieczna ścieżka.
  const callback = new URL("/auth/callback", origin);
  if (returnTo !== "/") callback.searchParams.set("powrot", returnTo);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callback.toString(),
      skipBrowserRedirect: true,
      // Po wylogowaniu Google pokazuje wybór konta (można zmienić konto albo zrezygnować),
      // zamiast od razu logować tym samym kontem.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data?.url) {
    console.error("[auth/google]", error?.message ?? "brak adresu Google");
    return NextResponse.redirect(new URL("/login?blad=google", origin), 303);
  }
  // 303: przeglądarka przechodzi GET-em na stronę logowania Google (ciasteczko PKCE idzie z tą odpowiedzią).
  return NextResponse.redirect(data.url, 303);
}
