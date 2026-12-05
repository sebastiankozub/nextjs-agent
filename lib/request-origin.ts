// Adres, pod którym aplikacja właśnie działa (lekcja 7, W3) – bez wpisywania localhost na sztywno.
// Lokalnie: origin z adresu żądania. Na hostingu (np. Vercel) przed aplikacją stoi pośrednik,
// który podaje prawdziwy adres w nagłówku x-forwarded-host (zalecenie dokumentacji Supabase).
import "server-only";

export function requestOrigin(req: Request): string {
  const origin = new URL(req.url).origin;
  if (process.env.NODE_ENV === "development") return origin;
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  // Tylko poprawna nazwa hosta (litery, cyfry, kropki, myślniki, opcjonalny port) – nic więcej.
  if (forwardedHost && /^[a-z0-9.-]+(:\d{1,5})?$/i.test(forwardedHost)) return `https://${forwardedHost}`;
  return origin;
}
