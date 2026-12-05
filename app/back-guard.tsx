"use client";

import { useEffect } from "react";

// Strażnik przycisku „Wstecz” (lekcja 7, W1 standard).
// Gdy przeglądarka przywraca stronę z pamięci (bfcache) zamiast pobrać ją z serwera, przeładowujemy ją.
// Serwer sprawdzi wtedy sesję – po wylogowaniu odeśle na /login, więc stare dane nie wrócą na ekran.
export default function BackGuard() {
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  return null;
}
