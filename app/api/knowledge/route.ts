import { handleImport, handleList } from "../../../lib/knowledge/knowledge-http";

// Osobista baza wiedzy (lekcja 6, W2; lekcja 10: walidacja treści i limit): lista (GET) i import ze strony /upload (POST).
// Każda metoda najpierw sprawdza sesję – bez niej 401, a baza i model nie są ruszane. Logika: lib/knowledge/knowledge-http.ts.

export async function GET() {
  return handleList("personal");
}

export async function POST(req: Request) {
  return handleImport(req, "personal");
}
