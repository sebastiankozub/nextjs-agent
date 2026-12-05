import { NO_SESSION_MESSAGE, getSessionUser } from "../../../../lib/auth";
import { deleteConversation, notFoundMessage, parseConversationId } from "../../../../lib/conversations";

// Usuwanie rozmowy z /history (lekcja 5, W2 – dla szybkich).
// Wiadomości znikają razem z rozmową (ON DELETE CASCADE w bazie).
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Najpierw sesja – bez niej baza nie jest ruszana.
  if (!(await getSessionUser())) {
    return Response.json(
      { error: NO_SESSION_MESSAGE },
      { status: 401 },
    );
  }
  const id = parseConversationId((await params).id);
  if (id === null) return Response.json({ error: "Nieprawidłowy numer rozmowy." }, { status: 400 });

  const result = await deleteConversation(id);
  if (!result.ok) return Response.json({ error: result.error }, { status: 500 });
  // RLS: cudza rozmowa jest niewidoczna, więc usunięcie nic nie zmienia → ta sama odpowiedź co dla nieistniejącej.
  if (!result.value) return Response.json({ error: notFoundMessage(id) }, { status: 404 });
  return Response.json({ ok: true });
}
