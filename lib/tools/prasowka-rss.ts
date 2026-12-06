// Prasówka: czysta logika kanału RSS Google News (adres, parsowanie, wybór najnowszych) – bez serwera i sieci,
// testowana w tests/webhook.test.mjs. Pobieranie: lib/tools/prasowka.ts.

export type Wiadomosc = {
  tytul: string;
  serwis: string;
  /** Data publikacji ISO (UTC) albo pusty tekst, gdy kanał jej nie podał. */
  data: string;
  /** Link dokładnie z kanału RSS – model go nie dotyka. */
  link: string;
};

/** Adres kanału: wiadomości z ostatnich 7 dni, po polsku. */
export function adresKanalu(temat: string) {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(`${temat} when:7d`)}&hl=pl&gl=PL&ceid=PL:pl`;
}

/** Sortuje od najnowszych i bierze pierwsze `liczba` wiadomości. */
export function najnowsze(lista: Wiadomosc[], liczba: number) {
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
