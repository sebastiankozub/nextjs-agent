// Adres projektu i klucz publishable Supabase – do logowania użytkowników (lekcja 7).
// Klucz publishable jest publiczny z założenia (trafia do przeglądarki). Sam niczego nie otwiera:
// danych pilnują reguły RLS w bazie. Klucz secret zostaje wyłącznie w lib/supabase/supabase.ts.
// Uwaga: Next.js wstawia zmienne NEXT_PUBLIC_* do kodu przeglądarki tylko przy bezpośrednim
// odwołaniu process.env.NEXT_PUBLIC_..., dlatego nie czytamy ich dynamicznie.
export function getSupabasePublicConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
  return url && key ? { url, key } : null;
}

export const AUTH_NOT_CONFIGURED =
  "Logowanie nie jest skonfigurowane: uzupełnij NEXT_PUBLIC_SUPABASE_URL i NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY w .env.local i uruchom serwer ponownie.";
