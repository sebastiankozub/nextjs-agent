// Next.js 16: plik pośredniczący nazywa się proxy.ts (dawniej middleware.ts).
// Odświeża sesję Supabase i odsyła niezalogowanych na /login – szczegóły w lib/supabase/supabase-proxy.ts.
import type { NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/supabase-proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Wszystko poza plikami statycznymi i obrazkami. Ikona, obraz podglądu i manifest są publiczne
  // (czytają je przeglądarka i serwisy pokazujące podgląd linku – bez logowania).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|manifest-icon/|opengraph-image|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
