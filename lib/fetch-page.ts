// Lekcja 8, W3: pobranie strony (np. ogłoszenia o pracę) jako zwykłego tekstu – tylko serwer.
// Ochrona przed SSRF: tylko http(s), bez localhost, adresów prywatnych i nazw wewnętrznych; limit czasu i rozmiaru.
import "server-only";

const MAX_BYTES = 1_500_000;
const MAX_TEXT = 12_000;

export type PageText =
  | { ok: true; url: string; title: string; text: string }
  | { ok: false; error: string; /** adres niedozwolony (SSRF) – nie próbujemy go też w wyszukiwarce */ blocked?: boolean };

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80")) return h.includes(":");
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

/** Adres, jeśli cały tekst to jeden link http(s); inaczej null. */
export function asSingleUrl(text: string): URL | null {
  const t = text.trim();
  if (!/^https?:\/\/\S+$/i.test(t)) return null;
  try {
    return new URL(t);
  } catch {
    return null;
  }
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** HTML → tekst: najpierw opis ogłoszenia z JSON-LD (JobPosting), potem treść strony bez skryptów i stylów. */
export function htmlToText(html: string): { title: string; text: string } {
  const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const parts: string[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const items = [JSON.parse(m[1])].flat();
      for (const it of items) {
        if (it && typeof it === "object" && String(it["@type"]).includes("JobPosting")) {
          const org = it.hiringOrganization?.name ? `Firma: ${it.hiringOrganization.name}\n` : "";
          parts.push(`${it.title ? `Stanowisko: ${it.title}\n` : ""}${org}${String(it.description ?? "")}`);
        }
      }
    } catch {
      // nieprawidłowy JSON-LD – pomijamy
    }
  }
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  parts.push(body);
  const text = decode(parts.join("\n\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim()
    .slice(0, MAX_TEXT);
  return { title, text };
}

export async function fetchPageText(url: URL, timeoutMs = 8000): Promise<PageText> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, error: "Dozwolone są tylko adresy http(s).", blocked: true };
  if (isBlockedHost(url.hostname)) return { ok: false, error: "Ten adres nie jest dozwolony (adres lokalny lub wewnętrzny).", blocked: true };
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": "Mozilla/5.0 (laba-agent; misja rozmowa o pracę)", accept: "text/html,text/plain" },
    });
    const finalUrl = new URL(res.url || url.toString());
    if (isBlockedHost(finalUrl.hostname)) return { ok: false, error: "Strona przekierowała na niedozwolony adres.", blocked: true };
    if (!res.ok) return { ok: false, error: `Strona odpowiedziała kodem ${res.status}.` };
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|text\/plain|application\/xhtml/i.test(type)) return { ok: false, error: "Pod tym adresem nie ma strony z tekstem." };
    const reader = res.body?.getReader();
    if (!reader) return { ok: false, error: "Pusta odpowiedź strony." };
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    await reader.cancel().catch(() => {});
    const raw = new TextDecoder("utf-8").decode(Buffer.concat(chunks));
    const { title, text } = /text\/plain/i.test(type) ? { title: "", text: raw.slice(0, MAX_TEXT) } : htmlToText(raw);
    return { ok: true, url: finalUrl.toString(), title, text };
  } catch (error) {
    console.error("[fetchPageText]", error);
    return { ok: false, error: "Nie udało się pobrać strony (brak odpowiedzi albo blokada)." };
  }
}
