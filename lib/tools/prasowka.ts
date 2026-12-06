import { AGENT_LIMITS } from "../instructions";

// Prasówka do porannego briefingu (lekcja 9): najnowsze wiadomości z darmowego kanału RSS Google News.
// Bez klucza i bez dodatkowych bibliotek – XML czytamy prostym parserem poniżej.
// NIE używamy wyszukiwania przez model (web search) – jest płatne przy każdym wywołaniu.

/** Temat prasówki – jedyne miejsce, w którym go zmieniasz (2–4 zwykłe słowa). */
export const PRASOWKA_TEMAT = "sztuczna inteligencja w małych firmach";
/** Ile wiadomości trafia do briefingu. */
export const PRASOWKA_LICZBA = 3;

const ZRODLO = "Google News RSS (news.google.com)";

export type Wiadomosc = {
  tytul: string;
  serwis: string;
  /** Data publikacji ISO (UTC) albo pusty tekst, gdy kanał jej nie podał. */
  data: string;
  /** Link dokładnie z kanału RSS – model go nie dotyka. */
  link: string;
};

export type Prasowka =
  | { ok: true; temat: string; wiadomosci: Wiadomosc[]; zrodlo: string; adres: string; pobranoISO: string }
  | { ok: false; temat: string; blad: string; zrodlo: string; pobranoISO: string };

/** Adres kanału: wiadomości z ostatnich 7 dni, po polsku. */
export function adresKanalu(temat: string) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(`${temat} when:7d`)}&hl=pl&gl=PL&ceid=PL:pl`;
}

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

/** Sortuje od najnowszych i bierze pierwsze `liczba` wiadomości. */
function najnowsze(lista: Wiadomosc[], liczba: number) {
  const czas = (w: Wiadomosc) => (w.data ? Date.parse(w.data) : 0);
  return [...lista].sort((a, b) => czas(b) - czas(a)).slice(0, liczba);
}

/** Elementy <item> z kanału RSS → tytuł, serwis, data, link. Pomija wpisy bez tytułu albo poprawnego linku. */
export function parsujRss(xml: string): Wiadomosc[] {
  const wynik: Wiadomosc[] = [];
  for (const [, blok] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const serwis = tekst(pole(blok, "source"));
    let tytul = tekst(pole(blok, "title"));
    // Google dopisuje serwis na końcu tytułu: „Tytuł - Serwis”.
    if (serwis && tytul.endsWith(` - ${serwis}`)) tytul = tytul.slice(0, -(serwis.length + 3)).trim();
    const link = bezpiecznyLink(tekst(pole(blok, "link")));
    const pub = Date.parse(tekst(pole(blok, "pubDate")));
    if (!tytul || !link) continue;
    wynik.push({ tytul: tytul.slice(0, 300), serwis: serwis.slice(0, 120), data: Number.isNaN(pub) ? "" : new Date(pub).toISOString(), link });
  }
  return wynik;
}

function pole(blok: string, tag: string): string {
  return blok.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))?.[1] ?? "";
}

/** CDATA, encje XML i znaczniki HTML → zwykły tekst w jednej linii. */
function tekst(surowy: string): string {
  return surowy
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tylko adresy http(s). */
function bezpiecznyLink(link: string): string {
  try {
    const url = new URL(link);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}
