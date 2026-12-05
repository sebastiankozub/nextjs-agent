// Klient Supabase dla przeglądarki – tylko logowanie, rejestracja i wylogowanie na stronie /login.
// Używa klucza publishable; sesję zapisuje w ciasteczkach, które potem weryfikuje serwer.
import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./supabase-config";

let client: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowserClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;
  client ??= createBrowserClient(config.url, config.key);
  return client;
}
