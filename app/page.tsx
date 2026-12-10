import type { Metadata } from "next";
import type { UIMessage } from "ai";
import { isAdmin } from "../lib/admin";
import { getSessionUser } from "../lib/auth";
import { getReplySigningKey, signReply } from "../lib/reply-signature";
import { loadConversation, parseConversationId } from "../lib/conversations";
import { onboardingState } from "../lib/onboarding";
import { getProfile } from "../lib/profile";
import Chat from "./chat";
import LandingPage from "./landing/landing-page";

// Lekcja 11: tytuł i opis strony głównej (podgląd w wyszukiwarce i w karcie przeglądarki).
export const metadata: Metadata = {
  title: "Personal Developer – asystent rozwoju osobistego",
  description:
    "Asystent dla klientów agencji rozwoju osobistego: zna Twoje cele, zapisuje postępy na wykresie i odpowiada z materiałów agencji – zawsze ze źródłem.",
};

export default async function Home({
  searchParams,
}: {
  // rozmowa=<numer> – otwiera rozmowę z /history; nowa=1 – pusta rozmowa (przycisk na /history).
  searchParams: Promise<{ rozmowa?: string; nowa?: string }>;
}) {
  // Zweryfikowana sesja Supabase. Bez niej – strona powitalna (lekcja 11): same stałe teksty,
  // bez modelu i bez bazy. Dane rozmów czytamy dopiero niżej, po sprawdzeniu sesji.
  const user = await getSessionUser();
  if (!user) return <LandingPage />;
  const params = await searchParams;
  const replyKey = getReplySigningKey();

  // Rozmowa z bazy (lekcja 5, W2) – czytana dopiero PO sprawdzeniu sesji:
  // wskazana w adresie (?rozmowa=…), pusta (?nowa=1) albo najnowsza.
  const fresh = params.nowa === "1";
  const requestedId = parseConversationId(params.rozmowa);
  const loaded = fresh ? null : await loadConversation(requestedId);
  const conversation = loaded?.ok ? loaded.value : null;
  // Imię z profilu – do powitania na starcie nowej rozmowy (lekcja 5, W3).
  const profile = await getProfile();
  const dbError =
    loaded && !loaded.ok
      ? loaded.error
      : requestedId !== null && !conversation
        ? `Nie znaleziono rozmowy nr ${requestedId}. Następna wiadomość zacznie nową rozmowę.`
        : null;
  const initialMessages: UIMessage[] = (conversation?.messages ?? []).map((m) => ({
    id: `db-${m.id}`,
    role: m.role,
    parts: [{ type: "text", text: m.content }],
    // Odpowiedź z naszej bazy podpisuje serwer – przy kolejnym pytaniu trafi do kontekstu modelu.
    ...(m.role === "assistant" && replyKey ? { metadata: { replySig: signReply(m.content, replyKey) } } : {}),
  }));
  // Tylko nazwa modelu trafia do przeglądarki — klucz API zostaje na serwerze.
  return (
    <Chat
      // Inna rozmowa = nowy czat (useChat bierze wiadomości startowe tylko przy pierwszym renderze).
      key={fresh ? "nowa" : `rozmowa-${conversation?.id ?? "brak"}`}
      modelId={process.env.OPENROUTER_MODEL ?? null}
      initialConversationId={conversation?.id ?? null}
      initialMessages={initialMessages}
      dbError={dbError}
      userName={profile.ok ? profile.value.name : null}
      // Pierwsze wejście (lekcja 7): brak hobby albo hobby bez parametrów → powitanie z pytaniami. Błąd bazy = nie pytamy.
      onboarding={profile.ok ? onboardingState(profile.value) : null}
      userEmail={user.email}
      accountName={user.name}
      avatarUrl={user.avatarUrl}
      // Lekcja 10: link do bazy wiedzy firmy tylko dla administratora (rolę ustala serwer).
      isAdmin={isAdmin(user)}
    />
  );
}
