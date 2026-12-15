import { tool } from "ai";
import { z } from "zod";
import { addProgress, listProgress, removeLastProgress } from "../progress";
import { buildCards, isValidDate, summarize, warsawToday, type ProgressEntry } from "../progress-stats";
import { isSensitive, trackInProfile } from "../profile";
import { teraz } from "./http";
import { containsLeak, payloadText } from "../security/output-filter";
import { logSecurityEvent, SECURITY_KINDS } from "../security/events";
import { currentUsageUser } from "../security/usage";

// Dziennik postępów: każdy wynik z datą, tabela progress_entries (RLS – każde konto widzi tylko swoje).
// Czyje to wpisy, ustala sesja (getUserDb), nie model. Sumy i porównanie tygodni liczy serwer.

const RECENT = 10;

const opis = (e: ProgressEntry) => ({
  data: e.date,
  hobby: e.hobby,
  parametr: e.metric,
  wartosc: e.value,
  jednostka: e.unit,
  ...(e.item ? { element: e.item } : {}),
});

const clean = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();

export const postepy = tool({
  description:
    "Dziennik postępów użytkownika. zapisz – gdy użytkownik mówi, co JUŻ zrobił, z liczbą " +
    "(„przebiegłem dziś 5 km”, „ćwiczyłem na gitarze 30 minut”); nie dla planów ani celów. " +
    "Wynik dla kilku elementów hobby (utworów, tras, książek) = osobne wywołanie zapisz dla każdego elementu, nigdy suma. " +
    "pokaz – gdy pyta „jak mi idzie?” albo o swoje wyniki; zwraca sumy i średnie z tego i poprzedniego tygodnia " +
    "(dla dystansu i czasu mów o sumie, dla tempa i ocen o średniej); przy elementach także razem dla całego parametru. " +
    "cofnij – usuwa ostatnio dodany wpis, tylko gdy użytkownik o to prosi.",
  inputSchema: z.object({
    akcja: z.enum(["zapisz", "pokaz", "cofnij"]),
    hobby: z
      .string()
      .min(2)
      .max(40)
      .optional()
      .describe("Hobby małymi literami, tak jak w profilu, np. „bieganie”. Wymagane przy zapisz, przy pokaz zawęża wyniki."),
    parametr: z.string().min(2).max(40).optional().describe("Co mierzymy, bez jednostki, np. „dystans”. Wymagane przy zapisz."),
    wartosc: z.number().min(0).max(1_000_000).optional().describe("Liczba. Wymagana przy zapisz."),
    jednostka: z.string().max(20).optional().describe("Jednostka, np. „km”, „min”, „stron”"),
    element: z
      .string()
      .min(2)
      .max(60)
      .optional()
      .describe(
        "Konkretny element hobby, którego dotyczy wynik, np. utwór „sonata księżycowa” albo trasa „las kabacki”. " +
          "Nazwa z listy elementów w profilu, jeśli tam jest. Pomiń, gdy wynik dotyczy całego hobby.",
      ),
    rodzajElementow: z
      .string()
      .min(2)
      .max(20)
      .optional()
      .describe("Rodzaj elementów w liczbie mnogiej, np. „utwory”, „trasy”, „książki” – nazwa listy w profilu"),
    data: z
      .string()
      .optional()
      .describe("Dzień wyniku RRRR-MM-DD, gdy to nie dziś (np. „wczoraj” – najpierw ustal datę narzędziem czas)"),
  }),
  execute: async ({ akcja, hobby, parametr, wartosc, jednostka, element, rodzajElementow, data }) => {
    const pobrano = teraz();
    const today = warsawToday();

    if (akcja === "zapisz") {
      if (!hobby?.trim() || !parametr?.trim() || wartosc === undefined) {
        return { blad: "Do zapisu potrzebne są: hobby, parametr i liczba.", pobrano };
      }
      const date = data ?? today;
      if (!isValidDate(date) || date > today) {
        return { blad: "Data musi mieć format RRRR-MM-DD i nie może być z przyszłości.", pobrano };
      }
      const entry = {
        date,
        hobby: clean(hobby),
        metric: clean(parametr),
        value: wartosc,
        unit: clean(jednostka ?? ""),
        // Przecinek rozdziela elementy na liście w profilu – w nazwie elementu go nie ma.
        item: clean((element ?? "").replace(/[,;]/g, " ")),
      };
      // Te same zasady co przy notatkach i profilu: bez tekstu instrukcji i bez danych wrażliwych (np. o zdrowiu).
      if (containsLeak(payloadText(entry))) {
        await logSecurityEvent(currentUsageUser(), SECURITY_KINDS.output, "narzędzie postępów: zapis zatrzymany filtrem");
        return { blad: "Tego wpisu nie zapisuję – zawiera wewnętrzne informacje asystenta.", pobrano };
      }
      if (isSensitive(`${entry.hobby} ${entry.metric} ${entry.item}`, "")) {
        return { blad: "Danych wrażliwych (np. o zdrowiu) nie zapisuję.", pobrano };
      }
      const saved = await addProgress(entry);
      if (!saved.ok) return { blad: saved.error, pobrano };
      // Profil dowiaduje się, co śledzimy. Gdy się nie uda, wynik i tak jest zapisany (błąd w logach serwera).
      await trackInProfile({ ...entry, itemsLabel: rodzajElementow ? clean(rodzajElementow) : undefined });
      return { zapisano: opis(saved.value), pobrano };
    }

    if (akcja === "cofnij") {
      const removed = await removeLastProgress();
      if (!removed.ok) return { blad: removed.error, pobrano };
      return removed.value ? { usunieto: opis(removed.value), pobrano } : { uwaga: "Nie ma żadnych wpisów do usunięcia.", pobrano };
    }

    const entries = await listProgress(hobby ? clean(hobby) : undefined);
    if (!entries.ok) return { blad: entries.error, pobrano };
    if (entries.value.length === 0) return { uwaga: "Brak zapisanych postępów.", pobrano };
    // Gdy wyniki mają elementy: dodatkowo suma całego parametru (np. cały czas ćwiczeń) – liczy serwer, nie model.
    const razem = entries.value.some((e) => e.item)
      ? buildCards(entries.value, today)
          .filter((c) => c.series.length > 1 || c.series[0]?.element)
          .map((c) => c.razem)
      : undefined;
    return {
      dzis: today,
      podsumowanie: summarize(entries.value, today),
      ...(razem ? { razem } : {}),
      ostatnieWpisy: entries.value.slice(0, RECENT).map(opis),
      pobrano,
    };
  },
});
