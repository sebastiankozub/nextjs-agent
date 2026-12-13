import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/supabase-server";

// Wylogowanie (lekcja 7): Supabase kończy sesję na tym urządzeniu i czyści swoje ciasteczka.
// Odpowiedź: przekierowanie na /login (działa też zwykłym formularzem, bez JavaScriptu).
export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut({ scope: "local" });
  const response = NextResponse.redirect(new URL("/login", req.url), 303);
  // Clear-Site-Data: przeglądarka usuwa z pamięci podręcznej strony poprzedniej osoby.
  response.headers.set("Clear-Site-Data", '"cache"');
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
