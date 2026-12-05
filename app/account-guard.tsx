"use client";

import { useEffect } from "react";

// Strażnik zmiany konta (lekcja 7, W2 standard).
// Gdy w innej karcie ktoś się wylogował albo zalogował na INNE konto, ta karta nadal pokazuje dane
// poprzedniej osoby. Przy powrocie do karty pytamy serwer, kto jest zalogowany:
// brak sesji → /login, inne konto → przeładowanie (serwer pokaże dane właściwej osoby).
export default function AccountGuard({ userEmail }: { userEmail: string | null }) {
  useEffect(() => {
    let checking = false;
    async function check() {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (res.status === 401) return window.location.replace("/login");
        if (!res.ok) return;
        const { email } = (await res.json()) as { email?: string | null };
        if ((email ?? null) !== userEmail) window.location.replace("/?nowa=1");
      } catch {
        // Brak sieci – sprawdzimy przy następnym powrocie do karty.
      } finally {
        checking = false;
      }
    }
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [userEmail]);
  return null;
}
