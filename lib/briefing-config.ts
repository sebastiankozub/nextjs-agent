// Lekcja 9: USTAWIENIA PORANNEGO BRIEFINGU w jednym miejscu – tu zmieniasz miasto, waluty, kryptowaluty i sekcje AI.
// (Temat prasówki z Google News: PRASOWKA_TEMAT w lib/tools/prasowka.ts.)

/**
 * Miasto pogody. Podajemy współrzędne wprost, bo samo „Leszno” w geokodowaniu może wskazać inne Leszno
 * (jest też Leszno pod Warszawą). To jest Leszno w Wielkopolsce.
 * Inne miasto: wpisz nazwę i współrzędne (np. z Google Maps: prawy przycisk → pierwsza linia).
 */
export const BRIEFING_MIEJSCE = { nazwa: "Leszno (Wielkopolska)", latitude: 51.8418, longitude: 16.5749 };

/** Waluty z kursem średnim NBP (kody ISO). */
export const BRIEFING_WALUTY = ["EUR", "USD"] as const;

/**
 * Ile największych kryptowalut (wg kapitalizacji, CoinGecko) pokazać. Pomijamy stablecoiny (USDT, USDC…)
 * oraz tokeny „opakowane” i stakingowe (np. Wrapped Bitcoin, stETH) – to nie są osobne waluty.
 */
export const BRIEFING_KRYPTO_LICZBA = 5;

/**
 * Sekcje „AI tech” – każda to osobne wyszukiwanie w internecie przez model (płatne przy każdym briefingu:
 * 1 wyszukiwanie = 1 sekcja). Usuń wpis z listy, żeby wyłączyć sekcję.
 */
const ZAKRES =
  "Najważniejsze wiadomości technologiczne o sztucznej inteligencji z ostatnich 7 dni: premiery i aktualizacje modeli AI " +
  "(nowe modele, wersje, istotne wyniki) oraz tematy sprzętowe (układy scalone i GPU dla AI, serwery, centra danych, " +
  "przepisy eksportowe dotyczące chipów). Pomiń wiadomości polityczne i finansowe bez związku z technologią. Obszar: ";

export const BRIEFING_SEKCJE_AI = [
  { id: "usa", tytul: "AI tech w USA", zapytanie: `${ZAKRES}Stany Zjednoczone (firmy amerykańskie, np. OpenAI, Google, Anthropic, Meta, NVIDIA, Microsoft).` },
  { id: "chiny", tytul: "AI tech w Chinach", zapytanie: `${ZAKRES}Chiny (firmy chińskie, np. DeepSeek, Alibaba/Qwen, Moonshot, Baidu, Huawei, SMIC).` },
  {
    id: "swiat",
    tytul: "AI tech w pozostałych krajach świata",
    zapytanie: `${ZAKRES}wszystkie kraje poza USA i Chinami (np. Europa, Wielka Brytania, Korea Południowa, Japonia, Tajwan, Indie, Bliski Wschód, Kanada).`,
  },
] as const;
