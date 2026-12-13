"use server";

// Lekcja 11, W2: blokada i odblokowanie konta – akcja serwera. Wszystko sprawdza serwer, w tej kolejności:
// 1) sesja, 2) ADMIN_EMAILS (osoba wywołująca), 3) poprawny identyfikator z przeglądarki,
// 4) konto istnieje w Supabase Auth, 5) to nie jest własne konto ani konto z ADMIN_EMAILS,
// 6) blokada wbudowana w Supabase Auth (ban_duration), 7) wpis w security_events (kto, kogo, kiedy).
import { revalidatePath } from "next/cache";
import { isAdmin, isAdminEmail, NO_ADMIN_MESSAGE } from "../../../lib/admin";
import { getSessionUser, NO_SESSION_MESSAGE } from "../../../lib/auth";
import { logSecurityEvent, SECURITY_KINDS } from "../../../lib/security/events";
import { getSupabase } from "../../../lib/supabase/supabase";

export type BanResult = { ok: boolean; message: string };

// Blokada „na zawsze” (100 lat); odblokowanie = "none" (dokumentacja ban_duration w typach @supabase/auth-js).
const BAN_FOREVER = "876000h";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setAccountBlocked(userId: unknown, block: unknown): Promise<BanResult> {
  const admin = await getSessionUser();
  if (!admin) return { ok: false, message: NO_SESSION_MESSAGE };
  if (!isAdmin(admin)) {
    await logSecurityEvent(admin, SECURITY_KINDS.admin, "akcja blokady konta");
    return { ok: false, message: NO_ADMIN_MESSAGE };
  }
  // Dane z przeglądarki traktujemy jak niezaufane: tylko UUID i prawdziwa wartość logiczna.
  if (typeof userId !== "string" || !UUID.test(userId) || typeof block !== "boolean") {
    return { ok: false, message: "Nieprawidłowe dane konta." };
  }
  if (userId === admin.id) return { ok: false, message: "Nie możesz zablokować własnego konta." };

  const db = getSupabase();
  if (!db) return { ok: false, message: "Brak konfiguracji serwera." };
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error || !data.user) return { ok: false, message: "Nie znaleziono takiego konta." };
  const target = data.user;
  // Adres administratora sprawdzamy na koncie z Supabase, nie na tym, co przysłała przeglądarka.
  if (isAdminEmail(target.email)) return { ok: false, message: "Konta administratora (ADMIN_EMAILS) nie można zablokować." };

  const { error: banError } = await db.auth.admin.updateUserById(userId, { ban_duration: block ? BAN_FOREVER : "none" });
  if (banError) {
    console.error("[panel admina: blokada]", banError);
    return { ok: false, message: "Nie udało się zmienić stanu konta. Spróbuj ponownie." };
  }
  const who = target.email ?? userId;
  await logSecurityEvent(
    admin,
    block ? SECURITY_KINDS.ban : SECURITY_KINDS.unban,
    `${block ? "zablokowano" : "odblokowano"} konto ${who}`,
  );
  revalidatePath("/admin/users");
  return { ok: true, message: block ? `Zablokowano konto ${who}.` : `Odblokowano konto ${who}.` };
}
