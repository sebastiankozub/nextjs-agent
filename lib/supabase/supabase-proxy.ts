// Odświeżanie sesji Supabase przy każdym żądaniu (wywoływane z proxy.ts – w Next.js 16 tak nazywa się
// dawny middleware). Do tego: niezalogowany na stronie innej niż /login → przekierowanie na /login.
// Endpointy /api/* nie są tu przekierowywane – każdy sam sprawdza sesję i zwraca 401.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeReturnPath } from "../safe-return-path";
import { getSupabasePublicConfig } from "./supabase-config";

const PUBLIC_PATHS = ["/login", "/auth"];

function isPublicPath(path: string) {
  // Lekcja 11: strona główna "/" jest publiczna TYLKO jako dokładny adres – pokazuje gościom stronę powitalną,
  // a zalogowanym czat (decyduje app/page.tsx po sprawdzeniu sesji). Pozostałe strony nadal wymagają logowania.
  if (path === "/") return true;
  // Rolka 15 s (lekcja 11, W1 standard) – same stałe napisy, bez danych. Tylko dokładny adres.
  if (path === "/rolka") return true;
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const config = getSupabasePublicConfig();
  // Bez konfiguracji nikt nie zostanie zalogowany: strony i tak przekierują na /login (z komunikatem),
  // a endpointy zwrócą 401.
  if (!config) return supabaseResponse;

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        // Odpowiedź z ciasteczkami sesji nie może trafić do pamięci podręcznej (cudza sesja!).
        Object.entries(headers ?? {}).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
      },
    },
  });

  // Dokumentacja: nic nie wstawiać między createServerClient a getClaims (losowe wylogowania).
  // getClaims weryfikuje podpis tokenu – samo odczytanie ciasteczka nie wystarcza.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims?.sub);

  const path = request.nextUrl.pathname;
  if (!loggedIn && !isPublicPath(path) && !path.startsWith("/api/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    // Zapamiętaj, dokąd ktoś chciał wejść – po zalogowaniu tam wróci (tylko adresy wewnątrz aplikacji).
    const returnTo = safeReturnPath(`${path}${request.nextUrl.search}`);
    if (returnTo !== "/") url.searchParams.set("powrot", returnTo);
    const redirect = NextResponse.redirect(url);
    // Przenosimy ciasteczka i nagłówki z odświeżenia sesji (np. wyczyszczona wygasła sesja).
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  // Strony z danymi zalogowanej osoby: zakaz zapisu w pamięci podręcznej przeglądarki i pośredników,
  // żeby „Wstecz” po wylogowaniu nie pokazał starej strony (przeglądarka musi zapytać serwer ponownie).
  if (!path.startsWith("/api/") && !path.startsWith("/_next/")) {
    supabaseResponse.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  }
  return supabaseResponse;
}
