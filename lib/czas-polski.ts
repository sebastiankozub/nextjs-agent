// Czas polski: briefing zapisujemy w UTC (kolumna created_at), a pokazujemy i porównujemy dni w Europe/Warsaw.
// Czysta logika bez serwera – testowana w tests/webhook.test.mjs.
const TIMEZONE = "Europe/Warsaw";

/** Dzień w czasie polskim (RRRR-MM-DD) dla momentu zapisanego w UTC. */
export function dzienPolski(iso: string | number | Date) {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: TIMEZONE });
}

/** Data i godzina po polsku z dopiskiem strefy – tak pokazujemy czas na ekranie i w odpowiedziach. */
export function czasPolski(iso: string) {
  return `${new Date(iso).toLocaleString("pl-PL", { timeZone: TIMEZONE, dateStyle: "medium", timeStyle: "short" })} (czas polski)`;
}
