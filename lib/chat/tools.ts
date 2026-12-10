import type { SessionUser } from "../auth";
import { checkRateLimit } from "../security/rate-limit";
import { currentUsageUser, withUsageRow } from "../security/usage";
import { logSecurityEvent, SECURITY_KINDS } from "../security/events";
import { containsLeak, payloadText } from "../security/output-filter";
import type { OpenRouterProvider } from "@openrouter/ai-sdk-provider";
import { tool, type UIMessageStreamWriter } from "ai";
import { z } from "zod";
import { generateStudioImage, MAX_IMAGE_PROMPT } from "../image-gen";
import { searchWeb } from "../web-search";
import { isSensitive, updateProfile } from "../profile";
import {
  czas,
  createDiagnostyka,
  dniRobocze,
  firma,
  kalkulator,
  kursKrypto,
  notatki,
  pogoda,
  postepy,
  przeliczCzas,
  searchKnowledge,
  strefaCzasowa,
  swieta,
  waluty,
  wikipedia,
} from "../tools";
import { ANSWER_TOOL, answerTool, type AcceptedAnswer } from "./answer";
import type { AgentTask } from "./task";
import { guardTools } from "./tool-guard";

type ChatToolsContext = {
  user: SessionUser;
  openrouter: OpenRouterProvider;
  modelId: string;
  writer: UIMessageStreamWriter;
  task: AgentTask;
  answer: AcceptedAnswer;
};

/** Komplet narzędzi czatu dla jednego zadania – każde (oprócz „odpowiedz”) za strażnikiem limitów. */
export function buildChatTools({ openrouter, modelId, writer, task, answer, user }: ChatToolsContext) {
  // Lista nazw dla diagnostyki – wypełniana niżej, czytana dopiero przy wywołaniu narzędzia.
  const toolNames: string[] = [];
  const tools = {
    wyszukajWInternecie: webSearchTool(openrouter, modelId, writer),
    // Narzędzia z danymi (lekcja 4, W1) – definicje w lib/tools/.
    pogoda,
    waluty,
    swieta,
    wikipedia,
    kalkulator,
    czas,
    strefaCzasowa,
    przeliczCzas,
    dniRobocze,
    firma,
    notatki,
    // Dziennik postępów – wyniki z datą w tabeli progress_entries.
    postepy,
    // Lekcja 6, W3: baza wiedzy (RAG) – fragmenty dokumentów z /upload.
    searchKnowledge,
    // Lekcja 5, W3: pamięć o użytkowniku w tabeli user_profiles.
    zapiszProfil: saveProfileTool(),
    diagnostyka: createDiagnostyka(() => diagnostics(modelId, task, toolNames)),
    kursKrypto,
    generujObraz: imageTool(user),
    [ANSWER_TOOL]: answerTool(task.calls, answer),
  };
  toolNames.push(...Object.keys(tools));
  return guardTools(tools, task, ANSWER_TOOL);
}

function diagnostics(modelId: string, task: AgentTask, toolNames: string[]) {
  const { maxSteps, maxToolCalls, maxTaskMs, toolTimeoutMs, slowToolTimeoutMs } = task.limits;
  return {
    model: modelId,
    narzedzia: toolNames,
    limitKrokow: maxSteps,
    limity: {
      wywolanNarzedzi: maxToolCalls,
      czasZadaniaS: maxTaskMs / 1000,
      czasNarzedziaS: toolTimeoutMs / 1000,
      czasWolnegoNarzedziaS: slowToolTimeoutMs / 1000,
    },
  };
}

/**
 * Wyszukiwanie Google jako NASZE narzędzie – wspólna funkcja searchWeb (lib/web-search.ts, też dla misji).
 * Linki z wyszukiwania od razu do przeglądarki (lista „Źródła” pod odpowiedzią). W głównej pętli model kończy
 * narzędziem „odpowiedz”, a nie tekstem – linki z wyszukiwania wbudowanego w pętlę by przepadły.
 */
function webSearchTool(openrouter: OpenRouterProvider, modelId: string, writer: UIMessageStreamWriter) {
  return tool({
    description:
      "Wyszukuje w internecie (Google) aktualne informacje: wydarzenia, nowości, ceny, fakty, których nie jesteś pewien. " +
      "Zwraca streszczenie wyników i listę źródeł (tytuł + link).",
    inputSchema: z.object({
      zapytanie: z.string().min(2).max(300).describe("Zapytanie do wyszukiwarki, najlepiej konkretne"),
    }),
    execute: async ({ zapytanie }) => {
      const result = await searchWeb({ openrouter, modelId, query: zapytanie, logTag: "api/agent wyszukajWInternecie" });
      if (!result.ok) return { blad: result.blad, pobrano: result.pobrano };
      for (const src of result.zrodla) writer.write({ type: "source-url", sourceId: src.url, url: src.url, title: src.title });
      const zrodla = result.zrodla.map(({ title, url }) => ({ title, url }));
      return { podsumowanie: result.podsumowanie, zrodla, pobrano: result.pobrano };
    },
  });
}

/** Pamięć o użytkowniku: jeden wiersz profilu, nowe fakty dopisywane, dane wrażliwe odrzucane przez serwer. */
function saveProfileTool() {
  return tool({
    description:
      "Zapisuje w profilu to, co użytkownik WPROST powiedział o sobie w aktualnej wiadomości: imię oraz fakty " +
      "(miasto, upodobania, ulubione jedzenie, styl odpowiedzi). " +
      "Wyników liczbowych z hobby (np. przebiegnięty dystans) tu NIE zapisuj – od tego jest narzędzie postepy. " +
      "Nowe fakty dopisuje do starych; ta sama nazwa = nowa wartość. " +
      "nowePola – preferencje, które użytkownik chce, żebyś śledził, a nie podał jeszcze wartości. " +
      "Nie używaj dla domysłów, planów, żartów, faktów o innych osobach ani danych wrażliwych (hasła, klucze, numery kart i kont, zdrowie).",
    inputSchema: z.object({
      imie: z.string().min(1).max(60).optional().describe("Imię użytkownika, jeśli je podał"),
      fakty: z
        .array(
          z.object({
            nazwa: z.string().min(2).max(40).describe("Krótka nazwa faktu, np. „miasto”, „ulubione jedzenie”"),
            wartosc: z.string().min(1).max(200).describe("Wartość, np. „Toruń”, „pierogi”"),
          }),
        )
        .max(10)
        .optional()
        .describe("Pozostałe fakty o użytkowniku jako pary nazwa–wartość"),
      nowePola: z
        .array(z.string().min(2).max(40))
        .max(10)
        .optional()
        .describe("Nazwy nowych preferencji do śledzenia, bez wartości, np. „dystans przebiegnięty”"),
      nieSledzParametrow: z
        .boolean()
        .optional()
        .describe(
          "true – użytkownik JAWNIE powiedział, że nie chce śledzić parametrów swoich hobby (przestań o nie dopytywać); " +
            "false – sam poprosił o śledzenie po wcześniejszej odmowie. Pomiń w innych przypadkach.",
        ),
    }),
    execute: async ({ imie, fakty = [], nowePola = [], nieSledzParametrow }) => {
      // Lekcja 10, W2: filtr wyjścia na zapisach – profil trafia do instrukcji, więc tekstu instrukcji/znacznika nie zapisujemy.
      if (containsLeak(payloadText({ imie, fakty, nowePola }))) {
        await logSecurityEvent(currentUsageUser(), SECURITY_KINDS.output, "narzędzie profilu: zapis zatrzymany filtrem");
        return { blad: "Tych danych nie zapisuję w profilu – zawierają wewnętrzne informacje asystenta." };
      }
      const safeFacts = fakty.filter((f) => !isSensitive(f.nazwa, f.wartosc));
      const facts = Object.fromEntries(safeFacts.map((f) => [f.nazwa, f.wartosc]));
      const name = imie && !isSensitive("imię", imie) ? imie : undefined;
      const newFields = nowePola.filter((field) => !isSensitive(field, ""));
      const odrzucone = [
        ...fakty.filter((f) => isSensitive(f.nazwa, f.wartosc)).map((f) => f.nazwa),
        ...nowePola.filter((field) => isSensitive(field, "")),
      ];
      if (!name && Object.keys(facts).length === 0 && newFields.length === 0 && nieSledzParametrow === undefined) {
        // Same dane wrażliwe to nie awaria narzędzia – tylko informacja dla modelu.
        return odrzucone.length
          ? { zapisano: {}, odrzucone, uwaga: "Danych wrażliwych nie zapisuję – nic nie zapisano." }
          : { blad: "Nie zapisano niczego – brak danych do zapisania." };
      }
      const saved = await updateProfile({ name, facts, newFields, trackingDeclined: nieSledzParametrow });
      if (!saved.ok) return { blad: saved.error };
      return {
        zapisano: { ...(name ? { imie: name } : {}), ...facts },
        ...(newFields.length ? { nowePola: newFields } : {}),
        ...(nieSledzParametrow !== undefined ? { nieSledzParametrow } : {}),
        ...(odrzucone.length ? { odrzucone, uwaga: "Danych wrażliwych nie zapisuję." } : {}),
        profil: saved.value,
      };
    },
  });
}

/**
 * Generowanie obrazu: obraz idzie do przeglądarki (wynik narzędzia),
 * model dostaje tylko krótki tekst (toModelOutput). Maks. 1 obraz na turę.
 */
function imageTool(user: SessionUser) {
  let imagesThisTurn = 0;
  return tool({
    description:
      "Generuje obraz (grafikę, plakat, ilustrację) z opisu. Użyj, gdy użytkownik prosi o obraz. " +
      "Gdy obraz zależy od danych (np. pogody), najpierw zbierz je innymi narzędziami i uwzględnij w opisie.",
    inputSchema: z.object({
      opis: z
        .string()
        .min(3)
        .max(MAX_IMAGE_PROMPT)
        .describe("Szczegółowy opis obrazu po polsku lub angielsku (maks. 500 znaków)"),
    }),
    execute: async ({ opis }) => {
      if (imagesThisTurn >= 1) return { blad: "W jednej odpowiedzi można wygenerować tylko jeden obraz." };
      imagesThisTurn++;
      // Lekcja 10: obraz z narzędzia to osobne płatne wywołanie – liczy się do wspólnego limitu godzinowego.
      const limit = await checkRateLimit(user, "api/agent:generujObraz");
      if (!limit.ok) return { blad: limit.message };
      // W3: tokeny obrazu idą do jego własnego wiersza api_usage.
      const result = await withUsageRow(limit.usageId, () => generateStudioImage(opis, "api/agent generujObraz"));
      if (!result.ok) return { blad: result.error };
      return { image: result.image, modelId: result.modelId, opis };
    },
    toModelOutput: ({ output }) => ({
      type: "text",
      value:
        output && "blad" in output && output.blad
          ? `Nie udało się wygenerować obrazu: ${output.blad}`
          : "Obraz wygenerowany i pokazany użytkownikowi.",
    }),
  });
}
