import { tool } from "ai";
import { z } from "zod";
import { TIMEZONE, getJson, teraz } from "./http";

// Publiczne API bez klucza: https://docs.coingecko.com/docs/keyless-public-api
// Opcjonalnie: darmowy klucz Demo w .env.local jako COINGECKO_DEMO_API_KEY (wyższy limit).
const COINGECKO = "https://api.coingecko.com/api/v3/simple/price";

const zaokr = (n: unknown, miejsca: number) =>
  typeof n === "number" ? Number(n.toFixed(miejsca)) : null;

export const kursKrypto = tool({
  description:
    "Pobiera aktualną cenę kryptowaluty w PLN i USD oraz zmianę z 24 h z publicznego API CoinGecko. " +
    "Użyj przy pytaniach o cenę lub kurs kryptowalut (bitcoin, ethereum, solana…). " +
    "Przyjmuje symbol (BTC, ETH), nazwę (Bitcoin) albo identyfikator CoinGecko (bitcoin).",
  inputSchema: z.object({
    kryptowaluta: z
      .string()
      .min(2)
      .max(40)
      .describe("Symbol (BTC), nazwa (Bitcoin) albo identyfikator CoinGecko (bitcoin)"),
  }),
  execute: async ({ kryptowaluta }) => {
    const pobrano = teraz();
    const zrodlo = "CoinGecko (coingecko.com)";
    const input = kryptowaluta.trim();

    const apiKey = process.env.COINGECKO_DEMO_API_KEY;
    const headers: Record<string, string> = apiKey ? { "x-cg-demo-api-key": apiKey } : {};

    // Próbujemy po kolei: identyfikator -> symbol -> nazwa.
    const proby: [string, string][] = [
      ["ids", input.toLowerCase().replace(/\s+/g, "-")],
      ["symbols", input.toLowerCase()],
      ["names", input],
    ];

    for (const [param, value] of proby) {
      const params = new URLSearchParams({
        [param]: value,
        vs_currencies: "pln,usd",
        include_24hr_change: "true",
        include_last_updated_at: "true",
      });
      const res = await getJson(`${COINGECKO}?${params}`, headers);

      if (!res.ok) {
        return {
          blad:
            res.status === 429
              ? "CoinGecko: przekroczony limit zapytań. Spróbuj za minutę."
              : "Serwis CoinGecko nie odpowiada. Spróbuj za chwilę.",
          pobrano,
        };
      }

      const entries = Object.entries(res.data ?? {}) as [string, any][];
      const [id, d] = entries[0] ?? [];
      if (id && d && typeof d.pln === "number") {
        return {
          kryptowaluta: id,
          cenaPLN: zaokr(d.pln, 2),
          cenaUSD: zaokr(d.usd, 2),
          zmiana24hProc: zaokr(d.pln_24h_change, 2),
          aktualizacja:
            typeof d.last_updated_at === "number"
              ? new Date(d.last_updated_at * 1000).toLocaleString("pl-PL", { timeZone: TIMEZONE })
              : null,
          zrodlo,
          pobrano,
        };
      }
    }

    return {
      blad: `CoinGecko nie zna kryptowaluty „${kryptowaluta}”. Podaj symbol (np. BTC) albo nazwę (np. Ethereum).`,
      pobrano,
    };
  },
});

// ---------------------------------------------------------------------------------------------------------
// Poranny briefing (lekcja 9): N największych kryptowalut wg kapitalizacji, bez stablecoinów i tokenów opakowanych.
// CoinGecko /coins/markets (ceny w PLN, zmiana 24 h) + lista stablecoinów z kategorii „stablecoins”.

export type Moneta = { id: string; symbol: string; nazwa: string; cenaPLN: number | null; zmiana24hProc: number | null; aktualizacjaISO: string | null };

export type TopKrypto =
  | { ok: true; monety: Moneta[]; zrodlo: string; dataDanych: string; pobranoISO: string }
  | { ok: false; blad: string; zrodlo: string; pobranoISO: string };

const COINGECKO_MARKETS = "https://api.coingecko.com/api/v3/coins/markets";
const ZRODLO_CG = "CoinGecko (coingecko.com), kapitalizacja rynkowa";
// Awaryjnie, gdy lista stablecoinów z CoinGecko nie odpowie: symbole na „usd…”, złoto tokenizowane i typowe stable.
const NIE_WALUTY_ID = new Set(["tether-gold", "pax-gold", "dai", "first-digital-usd", "true-usd", "paypal-usd", "ethena-usde", "usds"]);
// Tokeny „opakowane”, stakingowe i mostowane to ten sam majątek co oryginał (Wrapped Bitcoin, stETH…).
const POCHODNE_NAZWA = /wrapped|staked|bridged|\bpeg\b|restaked/i;

export async function topKrypto(liczba: number): Promise<TopKrypto> {
  const pobranoISO = new Date().toISOString();
  const apiKey = process.env.COINGECKO_DEMO_API_KEY;
  const headers: Record<string, string> = apiKey ? { "x-cg-demo-api-key": apiKey } : {};
  const [rynek, stable] = await Promise.all([
    getJson(`${COINGECKO_MARKETS}?${new URLSearchParams({ vs_currency: "pln", order: "market_cap_desc", per_page: "40", page: "1", sparkline: "false", price_change_percentage: "24h" })}`, headers),
    getJson(`${COINGECKO_MARKETS}?${new URLSearchParams({ vs_currency: "usd", category: "stablecoins", order: "market_cap_desc", per_page: "100", page: "1", sparkline: "false" })}`, headers),
  ]);
  if (!rynek.ok || !Array.isArray(rynek.data)) {
    const blad = rynek.ok === false && rynek.status === 429 ? "CoinGecko: przekroczony limit zapytań." : "Serwis CoinGecko nie odpowiada.";
    return { ok: false, blad, zrodlo: ZRODLO_CG, pobranoISO };
  }
  const stableIds = new Set<string>(stable.ok && Array.isArray(stable.data) ? stable.data.map((c: any) => String(c.id)) : []);

  const monety: Moneta[] = [];
  for (const c of rynek.data as any[]) {
    const symbol = String(c.symbol ?? "").toLowerCase();
    if (stableIds.has(c.id) || NIE_WALUTY_ID.has(c.id) || symbol.startsWith("usd") || POCHODNE_NAZWA.test(String(c.name ?? ""))) continue;
    monety.push({
      id: String(c.id),
      symbol: symbol.toUpperCase(),
      nazwa: String(c.name ?? c.id),
      cenaPLN: typeof c.current_price === "number" ? c.current_price : null,
      zmiana24hProc: typeof c.price_change_percentage_24h_in_currency === "number" ? Number(c.price_change_percentage_24h_in_currency.toFixed(2)) : null,
      aktualizacjaISO: typeof c.last_updated === "string" ? c.last_updated : null,
    });
    if (monety.length >= liczba) break;
  }
  if (monety.length === 0) return { ok: false, blad: "CoinGecko nie zwrócił żadnej kryptowaluty.", zrodlo: ZRODLO_CG, pobranoISO };
  const najnowsza = monety.map((m) => m.aktualizacjaISO).filter((x): x is string => Boolean(x)).sort().pop() ?? pobranoISO;
  const dataDanych = new Date(najnowsza).toLocaleDateString("sv-SE", { timeZone: TIMEZONE });
  return { ok: true, monety, zrodlo: ZRODLO_CG, dataDanych, pobranoISO };
}
