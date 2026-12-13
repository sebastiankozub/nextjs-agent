// Klient Supabase dla serwera (Server Components, route handlery) – działa „jako zalogowana osoba”:
// sesję bierze z ciasteczek żądania. Nowy klient na każde żądanie (zalecenie dokumentacji @supabase/ssr).
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "./supabase-config";

export async function createSupabaseServerClient() {
  // Najpierw ciasteczka: to czyni każdą stronę korzystającą z sesji dynamiczną (renderowaną
  // przy każdym żądaniu) – nawet gdy brakuje konfiguracji. Strona z sesją nie może być statyczna.
  const cookieStore = await cookies();
  const config = getSupabasePublicConfig();
  if (!config) return null;
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component nie może zapisywać ciasteczek – sesję odświeża proxy.ts.
        }
      },
    },
  });
}

/**
 * Baza „jako zalogowana osoba” (lekcja 7, W2) – dla rozmów, wiadomości i profilu.
 * Zapytania idą z tokenem z sesji, więc w bazie działa RLS: auth.uid() = zalogowana osoba,
 * polityki przepuszczają tylko jej wiersze, a kolumnę user_id wypełnia baza (domyślnie auth.uid()).
 * Bez sesji klient działa jako anonim i RLS nie zwraca żadnych wierszy.
 */
export async function getUserDb() {
  return createSupabaseServerClient();
}
