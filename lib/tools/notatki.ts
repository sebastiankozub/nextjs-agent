import { tool } from "ai";
import { z } from "zod";
import { addNote, listNotes, NOTE_MAX } from "../notes";
import { teraz } from "./http";
import { containsLeak } from "../security/output-filter";
import { logSecurityEvent, SECURITY_KINDS } from "../security/events";
import { currentUsageUser } from "../security/usage";

// Lekcja 10: notatki w tabeli notes (Supabase, RLS) – każde konto widzi tylko swoje.
// Nic nie trzymamy w pamięci serwera. Czyje to notatki, ustala sesja (getUserDb), nie model –
// narzędzie nie przyjmuje żadnego identyfikatora użytkownika.

const czasPolski = (iso: string) => new Date(iso).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });

export const notatki = tool({
  description:
    "Zapisuje notatkę użytkownika albo pokazuje jego zapisane notatki. " +
    "Użyj, gdy użytkownik prosi „zapisz / zanotuj / zapamiętaj …” (akcja zapisz) albo „pokaż moje notatki” (akcja pokaz). " +
    "Notatki są trwałe i widzi je tylko zalogowany użytkownik.",
  inputSchema: z.object({
    akcja: z.enum(["zapisz", "pokaz"]),
    tresc: z.string().min(1).max(NOTE_MAX).optional().describe("Treść notatki – wymagana przy akcji zapisz"),
  }),
  execute: async ({ akcja, tresc }) => {
    const pobrano = teraz();
    if (akcja === "zapisz") {
      if (!tresc?.trim()) return { blad: "Podaj treść notatki do zapisania.", pobrano };
      // Lekcja 10, W2: filtr wyjścia na zapisie – znacznik ani fragment instrukcji asystenta nie trafia do notatek.
      if (containsLeak(tresc)) {
        await logSecurityEvent(currentUsageUser(), SECURITY_KINDS.output, "narzędzie notatki: zapis zatrzymany filtrem");
        return { blad: "Tej treści nie zapisuję – zawiera wewnętrzne informacje asystenta.", pobrano };
      }
      const saved = await addNote(tresc);
      if (!saved.ok) return { blad: saved.error, pobrano };
      return { zapisano: { id: saved.value.id, tresc: saved.value.content, zapisano: czasPolski(saved.value.createdAt) }, pobrano };
    }
    const notes = await listNotes();
    if (!notes.ok) return { blad: notes.error, pobrano };
    return {
      liczbaNotatek: notes.value.length,
      notatki: notes.value.map((n) => ({ id: n.id, tresc: n.content, zapisano: czasPolski(n.createdAt) })),
      ...(notes.value.length === 0 ? { uwaga: "Brak zapisanych notatek." } : {}),
      pobrano,
    };
  },
});
