import { AUTOMATION_DENIED, hasValidSecret } from "../../../lib/briefing/automation-auth";
import { claimEvent, czasPolski, finishEvent, releaseClaim } from "../../../lib/briefing/briefings-store";
import { getBriefingConfig, publicMessage } from "../../../lib/openrouter-config";
import { DB_NOT_CONFIGURED, getSupabase } from "../../../lib/supabase/supabase";
import { WEBHOOK_MAX_BODY, opisBledowKsztaltu, reactToEvent, sprawdzTypZdarzenia, trescReakcji, webhookEventSchema } from "../../../lib/briefing/webhook";

// Lekcja 9, W3: POST /api/webhook – inny system zgłasza zdarzenie, agent zapisuje notatkę w tabeli briefings.
// Endpoint dla automatu: zamiast zalogowanej osoby sprawdza sekret WEBHOOK_SECRET z nagłówka Authorization
// (świadomy wyjątek – AGENTS.md). Kolejność: sekret (401) → kształt danych (400) → dopiero model i baza.
// Odrzucone wywołania nie tworzą wpisu i nie wywołują modelu. Agent niczego nie wysyła na zewnątrz.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };
const fail = (kind: string, message: string, status: number) => Response.json({ ok: false, kind, message }, { status, headers: NO_STORE });

export async function POST(req: Request) {
  // 1. Sekret – bez niego nic się nie uruchamia.
  if (!hasValidSecret(req, "WEBHOOK_SECRET")) return fail("auth", AUTOMATION_DENIED, 401);

  // 2. Kształt danych: event_id (tekst), type (tekst), data (obiekt).
  const raw = await req.text();
  if (raw.length > WEBHOOK_MAX_BODY) return fail("input", `Żądanie jest za duże (najwyżej ${WEBHOOK_MAX_BODY} znaków).`, 400);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("input", "Żądanie nie jest poprawnym JSON-em.", 400);
  }
  const parsed = webhookEventSchema.safeParse(body);
  if (!parsed.success) return fail("input", opisBledowKsztaltu(parsed.error), 400);
  // Znane typy (np. nowe_zlecenie) mają własne wymagane pola w data.
  const typed = sprawdzTypZdarzenia(parsed.data);
  if (!typed.ok) return fail("input", typed.message, 400);
  const event = typed.event;

  // 3. Konfiguracja i baza – czytelny błąd z nazwą zmiennej (bez wartości).
  const config = getBriefingConfig();
  if (!config.ok) return fail("config", config.message, 500);
  const db = getSupabase();
  if (!db) return fail("config", publicMessage(DB_NOT_CONFIGURED, "CONFIG"), 500);

  // 4. Jedno zdarzenie = jedna reakcja: rezerwujemy wiersz po event_id (unikalny indeks). Powtórka – bez modelu i bez nowego wpisu.
  const claim = await claimEvent(db, event);
  if (claim.kind === "error") return fail("db", claim.message, 500);
  if (claim.kind === "duplicate") {
    const godzina = czasPolski(claim.createdAt);
    console.log(`[webhook] zdarzenie=${event.event_id} POWTÓRKA (wpis id ${claim.id}, status ${claim.status}, ${godzina})`);
    return Response.json(
      {
        ok: true,
        powtorka: true,
        id: claim.id,
        trigger: "webhook",
        status: claim.status,
        godzina,
        message: `To powtórka: zdarzenie ${event.event_id} już przyjęto (wpis id ${claim.id}, ${godzina}). Nie tworzę drugiego wpisu.`,
      },
      { headers: NO_STORE },
    );
  }

  // 5. Reakcja agenta (notatka dla człowieka). Gdy model zawiedzie – zwalniamy rezerwację, żeby można było ponowić.
  const reaction = await reactToEvent(event, config);
  if (!reaction.ok) {
    await releaseClaim(db, claim.id);
    return fail("model", reaction.message, 502);
  }
  const saved = await finishEvent(db, claim.id, {
    content: trescReakcji(event, reaction.tekst),
    sources: { zdarzenie: event, model: config.modelId, wygenerowanoISO: new Date().toISOString() },
  });
  if (!saved.ok) return fail("db", saved.message, 500);

  const godzina = czasPolski(claim.createdAt);
  console.log(`[webhook] zdarzenie=${event.event_id} typ=${event.type} status=ok id=${claim.id} ${godzina}`);
  return Response.json(
    { ok: true, id: claim.id, trigger: "webhook", status: "ok", godzina, reakcja: reaction.tekst },
    { headers: NO_STORE },
  );
}
