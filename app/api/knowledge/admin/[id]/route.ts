import { handleDelete } from "../../../../../lib/knowledge/knowledge-http";

// Lekcja 10: usunięcie dokumentu z bazy wiedzy firmy – tylko administrator.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleDelete((await params).id, "admin");
}
