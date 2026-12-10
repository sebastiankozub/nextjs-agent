// Lekcja 11, W2: ceny modeli do SZACUNKU kosztów w panelu /admin/dashboard. Jedyne miejsce z cenami.
// Nie zapisujemy kosztu wywołań (api_usage ma tylko model i tokeny), więc koszt = tokeny × cena stąd.
// Jednostka: dolary (USD) za 1 000 000 tokenów. null = ceny nie znamy → panel pokazuje „brak danych”, nie zero.
// Ceny sprawdzaj na https://openrouter.ai/models (strona modelu → Pricing) i wpisuj z datą.

export type ModelPrice = { input: number; output: number };

export const MODEL_PRICES: Record<string, ModelPrice | null> = {
  // OpenRouter, /api/v1/embeddings/models, sprawdzone 2026-12-10: 0.00000002 USD za token wejściowy.
  "openai/text-embedding-3-small": { input: 0.02, output: 0 },
  // Model czatu – nie ma go w publicznym cenniku OpenRouter (sprawdzone 2026-12-10). Uzupełnij, gdy znasz cenę,
  // np. { input: 0.3, output: 2.5 }. Do tego czasu koszty czatu w panelu = „brak danych”.
  "google/gemini-3.8-flash": null,
};

/**
 * Szacunek kosztu jednego wiersza api_usage (USD) albo null, gdy nie da się go policzyć:
 * nieznana cena albo kilka modeli w jednym wierszu (tokeny są zsumowane, nie wiemy, ile przypada na który).
 */
export function estimateCost(model: string | null, inputTokens: number, outputTokens: number): number | null {
  if (inputTokens + outputTokens === 0) return 0;
  const models = String(model ?? "").split(", ").filter(Boolean);
  if (models.length !== 1) return null;
  const price = MODEL_PRICES[models[0]];
  if (!price) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
