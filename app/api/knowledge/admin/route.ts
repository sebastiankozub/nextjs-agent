import { handleImport, handleList } from "../../../../lib/knowledge/knowledge-http";

// Lekcja 10: baza wiedzy firmy – lista i import TYLKO dla adresów z ADMIN_EMAILS (sprawdzane na serwerze; inni → 403).
export async function GET() {
  return handleList("admin");
}

export async function POST(req: Request) {
  return handleImport(req, "admin");
}
