// Notatki użytkownika (lekcja 10) – tabela notes w Supabase.
// Połączenie zalogowanej osoby (getUserDb, jak profil): RLS „tylko własne notatki” pilnuje rozdziału kont.
// user_id NIE jest tu podawany – wpisuje go baza (default auth.uid()) z tokenu sesji, nie model.
import "server-only";
import { AUTH_NOT_CONFIGURED } from "./supabase/supabase-config";
import { getUserDb } from "./supabase/supabase-server";

export const NOTE_MAX = 500;
const LIST_LIMIT = 50;

export type Note = { id: number; content: string; createdAt: string };
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function fail(where: string, error: { code?: string; message?: string } | null): { ok: false; error: string } {
  console.error(`[notatki ${where}]`, error);
  const msg = error?.message ?? "";
  if (error?.code === "42P01" || /does not exist|schema cache/i.test(msg)) {
    return { ok: false, error: "Brak tabeli notes w Supabase – uruchom skrypt z baza.sql (lekcja 10)." };
  }
  if (error?.code === "42501" || /permission denied/i.test(msg)) {
    return { ok: false, error: "Brak uprawnień do tabeli notes – sprawdź politykę RLS i grant z baza.sql." };
  }
  return { ok: false, error: "Nie udało się zapisać ani odczytać notatek. Spróbuj ponownie za chwilę." };
}

export async function addNote(content: string): Promise<Result<Note>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db
    .from("notes")
    .insert({ content: content.trim().slice(0, NOTE_MAX) })
    .select("id, content, created_at")
    .single();
  if (error || !data) return fail("zapis", error);
  return { ok: true, value: { id: data.id as number, content: data.content as string, createdAt: data.created_at as string } };
}

export async function listNotes(): Promise<Result<Note[]>> {
  const db = await getUserDb();
  if (!db) return { ok: false, error: AUTH_NOT_CONFIGURED };
  const { data, error } = await db
    .from("notes")
    .select("id, content, created_at")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) return fail("odczyt", error);
  return {
    ok: true,
    value: (data ?? []).map((n) => ({ id: n.id as number, content: n.content as string, createdAt: n.created_at as string })),
  };
}
