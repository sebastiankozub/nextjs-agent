// Next.js 16: plik pośredniczący nazywa się proxy.ts (dawniej middleware.ts).
// Odświeża sesję Supabase i odsyła niezalogowanych na /login – szczegóły w lib/supabase-proxy.ts.
import type { NextRequest } from "next/server";
import { updateSession } from "./lib/supabase-proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Wszystko poza plikami statycznymi i obrazkami.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
