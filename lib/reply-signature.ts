// Podpis odpowiedzi czatu (czat ujednolicony, wariant A – zostaje z lekcji 2–3).
// Serwer podpisuje KAŻDĄ sprawdzoną odpowiedź. Przy kolejnym zapytaniu przyjmuje wiadomość asystenta
// z przeglądarki tylko z poprawnym podpisem – podrobiona „wcześniejsza wypowiedź asystenta” odpada.
//
// Lekcja 7: SESSION_SECRET zniknął razem ze wspólnym hasłem. Klucz podpisu wyprowadzamy z klucza
// SUPABASE_SECRET_KEY (i tak tylko na serwerze), z własnym przedrostkiem – nie da się go użyć do niczego innego.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type ReplySigningKey = { key: Buffer };

export function getReplySigningKey(): ReplySigningKey | null {
  const base = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
  if (!base) return null;
  return { key: createHmac("sha256", base).update("studio-nova/reply-signing/v1").digest() };
}

export function signReply(text: string, signing: ReplySigningKey): string {
  return createHmac("sha256", signing.key).update(`reply.v1|${text}`).digest("base64url");
}

export function isValidReplySignature(text: string, signature: unknown, signing: ReplySigningKey): boolean {
  if (typeof signature !== "string") return false;
  const a = Buffer.from(signature);
  const b = Buffer.from(signReply(text, signing));
  return a.length === b.length && timingSafeEqual(a, b);
}
