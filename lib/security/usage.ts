// Lekcja 10, W3: tokeny w rejestrze api_usage.
// checkRateLimit zapisuje wiersz wywołania (po sesji, przed modelem). Endpoint „podpina” ten wiersz do bieżącego
// zapytania (bindUsageRow), a każde wywołanie modelu w tym zapytaniu – czat (każdy krok), tytuł rozmowy, embeddingi,
// obraz – dopisuje do niego nazwę modelu oraz tokeny wejściowe i wyjściowe z informacji o użyciu z AI SDK
// (result.usage / onStepEnd usage / embed usage.tokens). Liczb nie szacujemy.
// Bez podpiętego wiersza (automat: webhook, briefing z crona) nic nie zapisujemy – to nie są wywołania użytkownika.
import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { SessionUser } from "../auth";
import { getSupabase } from "../supabase/supabase";

type UsageRow = { id: number; chain: Promise<void>; user: SessionUser | null };
const store = new AsyncLocalStorage<UsageRow>();

/** Podpina wiersz api_usage do reszty bieżącego zapytania (wołać zaraz po udanym checkRateLimit). */
export function bindUsageRow(usageId: number, user: SessionUser): void {
  store.enterWith({ id: usageId, chain: Promise.resolve(), user });
}

/** Uruchamia fn z osobnym wierszem api_usage (np. obraz z narzędzia czatu – ma własny wiersz limitu). */
export function withUsageRow<T>(usageId: number, fn: () => Promise<T>): Promise<T> {
  return store.run({ id: usageId, chain: Promise.resolve(), user: store.getStore()?.user ?? null }, fn);
}

/** Pola użycia z AI SDK: LanguageModelUsage / ImageModelUsage (inputTokens, outputTokens) albo EmbeddingModelUsage (tokens). */
export type SdkUsage = { inputTokens?: number | null; outputTokens?: number | null; tokens?: number | null } | null | undefined;

const n = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

/**
 * Dopisuje tokeny jednego wywołania modelu do podpiętego wiersza (sumuje kolejne wywołania w tym samym zapytaniu).
 * Nie rzuca błędów – rejestr nie może zepsuć odpowiedzi. Zapisy jednego zapytania idą po kolei (bez wyścigu).
 */
export function recordUsage(modelId: string, usage: SdkUsage): Promise<void> {
  const row = store.getStore();
  if (!row) return Promise.resolve();
  const input = n(usage?.inputTokens) + n(usage?.tokens);
  const output = n(usage?.outputTokens);
  row.chain = row.chain.then(() => addToRow(row.id, modelId, input, output)).catch((error) => {
    console.error("[api_usage tokeny]", error);
  });
  return row.chain;
}

async function addToRow(id: number, modelId: string, input: number, output: number): Promise<void> {
  const db = getSupabase();
  if (!db) return;
  const { data, error } = await db.from("api_usage").select("model, input_tokens, output_tokens").eq("id", id).single();
  if (error || !data) {
    console.error("[api_usage tokeny odczyt]", error);
    return;
  }
  const models = new Set(String(data.model ?? "").split(", ").filter(Boolean));
  models.add(modelId);
  const { error: updateError } = await db
    .from("api_usage")
    .update({
      model: [...models].join(", "),
      input_tokens: Number(data.input_tokens ?? 0) + input,
      output_tokens: Number(data.output_tokens ?? 0) + output,
    })
    .eq("id", id);
  if (updateError) console.error("[api_usage tokeny zapis]", updateError);
}

/** Do opcji generateText/streamText: `onStepEnd: recordStepUsage` – każdy krok (wywołanie modelu) dopisuje swoje tokeny. */
export function recordStepUsage(step: { model: { modelId: string }; usage: SdkUsage }): Promise<void> {
  return recordUsage(step.model.modelId, step.usage);
}

/** Zalogowana osoba bieżącego zapytania (do logu zdarzeń w miejscach bez dostępu do sesji, np. narzędzia czatu). */
export function currentUsageUser(): SessionUser | null {
  return store.getStore()?.user ?? null;
}
