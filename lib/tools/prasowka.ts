import { AGENT_LIMITS } from "../instructions";
import { adresKanalu, najnowsze, parsujRss, type Wiadomosc } from "./prasowka-rss";

export { adresKanalu, parsujRss } from "./prasowka-rss";
export type { Wiadomosc } from "./prasowka-rss";

// Prasówka do porannego briefingu (lekcja 9): najnowsze wiadomości z darmowego kanału RSS Google News.
// Bez klucza i bez dodatkowych bibliotek – XML czytamy prostym parserem poniżej.
// NIE używamy wyszukiwania przez model (web search) – jest płatne przy każdym wywołaniu.

/** Temat prasówki – jedyne miejsce, w którym go zmieniasz (2–4 zwykłe słowa). */
export const PRASOWKA_TEMAT = "sztuczna inteligencja w małych firmach";
/** Ile wiadomości trafia do briefingu. */
export const PRASOWKA_LICZBA = 3;

const ZRODLO = "Google News RSS (news.google.com)";

export type Prasowka =
  | { ok: true; temat: string; wiadomosci: Wiadomosc[]; zrodlo: string; adres: string; pobranoISO: string }
  | { ok: false; temat: string; blad: string; zrodlo: string; pobranoISO: string };

/** Pobiera kanał i zwraca najnowsze wiadomości. Nie rzuca wyjątków. */
export async function pobierzPrasowke(temat = PRASOWKA_TEMAT, liczba = PRASOWKA_LICZBA): Promise<Prasowka> {
  const adres = adresKanalu(temat);
  const pobranoISO = new Date().toISOString();
  const NIE_ODPOWIADA = "Kanał Google News nie odpowiada. Spróbuj za chwilę.";
  for (let proba = 0; proba <= AGENT_LIMITS.toolRetries; proba++) {
    if (proba > 0) await new Promise((r) => setTimeout(r, 500));
    try {
      const res = await fetch(adres, {
        signal: AbortSignal.timeout(AGENT_LIMITS.toolTimeoutMs),
        headers: { accept: "application/rss+xml, application/xml, text/xml" },
        cache: "no-store",
      });
      if (!res.ok) {
        console.error(`[prasówka] HTTP ${res.status} (próba ${proba + 1})`);
        if (res.status < 500 && res.status !== 429) return { ok: false, temat, blad: NIE_ODPOWIADA, zrodlo: ZRODLO, pobranoISO };
        continue;
      }
      const wiadomosci = najnowsze(parsujRss(await res.text()), liczba);
      return { ok: true, temat, wiadomosci, zrodlo: ZRODLO, adres, pobranoISO };
    } catch (error) {
      console.error(`[prasówka] ${error instanceof Error ? error.name : "błąd"} (próba ${proba + 1})`);
    }
  }
  return { ok: false, temat, blad: NIE_ODPOWIADA, zrodlo: ZRODLO, pobranoISO };
}
