// Wspólna obsługa endpointów bazy wiedzy (osobistej /api/knowledge i firmy /api/knowledge/admin).
// Kolejność: sesja (i rola admina dla bazy firmy) → limit wywołań (tylko import – embeddingi są płatne) → walidacja → model.
import "server-only";
import { isAdmin, NO_ADMIN_MESSAGE } from "./admin";
import { NO_SESSION_MESSAGE, getSessionUser, type SessionUser } from "./auth";
import { deleteDocument, findDocumentsByTitle, importDocument, listDocuments, validateDocument, type KnowledgeScope } from "./knowledge";
import { validateDocumentSafety } from "./security/input-guard";
import { checkRateLimit, limitJson } from "./security/rate-limit";
import { bindUsageRow } from "./security/usage";
import { logSecurityEvent, SECURITY_KINDS } from "./security/events";

type Access = { ok: true; user: SessionUser } | { ok: false; response: Response };

/** Sesja zawsze; dla bazy firmy dodatkowo e-mail z ADMIN_EMAILS (sprawdzane na serwerze). */
export async function knowledgeAccess(scope: KnowledgeScope): Promise<Access> {
  const user = await getSessionUser();
  if (!user) return { ok: false, response: Response.json({ error: NO_SESSION_MESSAGE }, { status: 401 }) };
  if (scope === "admin" && !isAdmin(user)) {
    await logSecurityEvent(user, SECURITY_KINDS.admin, "API bazy wiedzy firmy");
    return { ok: false, response: Response.json({ error: NO_ADMIN_MESSAGE }, { status: 403 }) };
  }
  return { ok: true, user };
}

export async function handleList(scope: KnowledgeScope): Promise<Response> {
  const access = await knowledgeAccess(scope);
  if (!access.ok) return access.response;
  const result = await listDocuments(scope);
  if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
  return Response.json({ documents: result.value });
}

export async function handleDelete(rawId: string, scope: KnowledgeScope): Promise<Response> {
  const access = await knowledgeAccess(scope);
  if (!access.ok) return access.response;
  const id = /^\d{1,15}$/.test(rawId) ? Number(rawId) : null;
  if (id === null) return Response.json({ error: "Nieprawidłowy numer dokumentu." }, { status: 400 });
  const result = await deleteDocument(id, scope);
  if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
  if (!result.value) return Response.json({ error: "Nie ma takiego dokumentu – mógł już zostać usunięty." }, { status: 404 });
  return Response.json({ ok: true });
}

/**
 * Import. Błędy danych i konflikt tytułu → zwykły JSON (400 / 409 / 429).
 * Sam import → strumień NDJSON (jedna linia JSON na zdarzenie), żeby przeglądarka widziała etapy na bieżąco:
 *   {"type":"stage","stage":"split"|"embed"|"save"}
 *   {"type":"done", ...wynik}  albo  {"type":"error","stage":…,"error":…,"hint":…}
 */
export async function handleImport(req: Request, scope: KnowledgeScope): Promise<Response> {
  const access = await knowledgeAccess(scope);
  if (!access.ok) return access.response;
  const limit = await checkRateLimit(access.user, scope === "admin" ? "api/knowledge/admin" : "api/knowledge");
  if (!limit.ok) return limitJson(limit);
  bindUsageRow(limit.usageId, access.user); // W3: tokeny modelu z tego zapytania trafią do tego wiersza api_usage

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Nieprawidłowe zapytanie." }, { status: 400 });
  }
  const { title, content, replace, method } = (body ?? {}) as { title?: unknown; content?: unknown; replace?: unknown; method?: unknown };
  // Sposób dzielenia: „fixed” = stałe kawałki; cokolwiek innego (albo brak) = akapity.
  const chunkMethod = method === "fixed" ? "fixed" : "paragraphs";
  if (typeof title !== "string" || typeof content !== "string") {
    return Response.json({ error: "Tytuł i treść muszą być tekstem." }, { status: 400 });
  }
  const invalid = validateDocument(title, content);
  if (invalid) return Response.json({ error: invalid }, { status: 400 });
  const unsafe = validateDocumentSafety(title, content);
  if (unsafe) {
    // Lekcja 10, W3: odrzucony dokument → security_events (bez treści dokumentu).
    await logSecurityEvent(access.user, SECURITY_KINDS.document, scope === "admin" ? "baza firmy: polecenie dla AI w dokumencie" : "baza osobista: polecenie dla AI w dokumencie");
    return Response.json({ error: unsafe }, { status: 400 });
  }

  // Ten sam tytuł = nowa wersja tego samego źródła. Bez zgody (replace: true) nic nie zastępujemy.
  const existing = await findDocumentsByTitle(title, scope);
  if (!existing.ok) return Response.json({ error: existing.error, stage: "save" }, { status: 500 });
  if (existing.value.length > 0 && replace !== true) {
    return Response.json({ conflict: true, error: "Dokument o tym tytule już jest w bazie.", existing: existing.value }, { status: 409 });
  }
  const replaceIds = existing.value.map((d) => d.id);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: unknown) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      try {
        const result = await importDocument(title, content, replaceIds, (stage) => send({ type: "stage", stage }), chunkMethod, scope);
        if (result.ok) send({ type: "done", ...result.value });
        else send({ type: "error", stage: result.stage, error: result.error, hint: result.hint });
      } catch (error) {
        console.error("[baza wiedzy: import]", error);
        send({ type: "error", stage: "save", error: "Nieoczekiwany błąd serwera.", hint: "Szczegóły są w terminalu serwera. Spróbuj ponownie." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
