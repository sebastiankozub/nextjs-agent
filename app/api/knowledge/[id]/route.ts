import { handleDelete } from "../../../../lib/knowledge/knowledge-http";

// Usunięcie dokumentu z osobistej bazy wiedzy (RLS: tylko własne).
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleDelete((await params).id, "personal");
}
