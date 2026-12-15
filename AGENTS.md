# AGENTS.md — zasady pracy w projekcie laba-agent

StepByStep – asystent rozwoju osobistego z kursu LABA (Agenci AI). Next.js 16 (App Router) + AI SDK 7 + OpenRouter + Supabase.
Projekt rozwijany lekcja po lekcji. `CLAUDE.md` tylko importuje ten plik.

## Co czytać i kiedy

| Zanim… | Przeczytaj |
|---|---|
| zaczniesz szukać, gdzie co jest | [docs/techniczne/architektura.md](docs/techniczne/architektura.md) (mapa kodu, czat, narzędzia, RAG) |
| zmienisz endpoint, zapytanie do bazy, narzędzie agenta, stronę admina | [docs/techniczne/bezpieczenstwo.md](docs/techniczne/bezpieczenstwo.md) – **obowiązkowo** |
| uruchomisz testy albo skrypt | [docs/techniczne/skrypty-i-testy.md](docs/techniczne/skrypty-i-testy.md) |
| zrobisz commit/push do `main` albo zmienisz bazę | [docs/techniczne/wdrozenie.md](docs/techniczne/wdrozenie.md) – push do `main` = deploy na produkcję, baza wspólna z produkcją |
| zmienisz coś, co widzi użytkownik, instalację, zmienne albo bazę | [docs/uzytkownik/](docs/uzytkownik/README.md) – i zaktualizuj odpowiedni plik |
| użyjesz API AI SDK | `node_modules/ai/docs/` (np. `03-ai-sdk-core/30-embeddings.mdx`); dostawca: `node_modules/@openrouter/ai-sdk-provider/dist/index.d.ts` |
| użyjesz API Next.js | `node_modules/next/dist/docs/` (Next 16 różni się od starszych, np. `proxy.ts` zamiast `middleware.ts`) |

`docs/lekcja-*` i `docs/*-do-oddania/` to **archiwum oddanych prac** – nie zmieniaj ich i nie traktuj jako opisu aktualnego stanu.

## Zasady, których nie wolno złamać

- **Nie pisz z pamięci** – API sprawdzaj w `node_modules` (wersje przypięte w `package.json`).
- **Nie czytaj i nie wypisuj `.env.local`.** Nazwy zmiennych są w `.env.example`; nowa zmienna = wpis tam (bez wartości)
  + wzmianka w `docs/uzytkownik/instalacja.md`.
- **Każdy endpoint najpierw `getSessionUser()`** (`lib/auth.ts`) → bez sesji **401** (`NO_SESSION_MESSAGE`), zanim dotknie bazy
  albo modelu. Strony bez sesji → `redirect("/login")`. Wyjątki: `/api/cron/*`, `/api/webhook` – sekret przez `hasValidSecret()`.
- **Endpoint z modelem:** sesja → `checkRateLimit` → `bindUsageRow` → walidacja → model; tokeny przez `recordStepUsage` / `recordUsage`.
- **Dane użytkownika tylko przez `getUserDb()`** (`lib/supabase/supabase-server.ts`, RLS). `getSupabase()` (klucz secret) – wyłącznie
  w wyjątkach opisanych w `bezpieczenstwo.md`. Tożsamość tylko z sesji – nigdy z formularza, adresu ani od modelu.
- RLS na wszystkich tabelach zostaje włączony; `user_id` wpisuje baza. **Każda zmiana w bazie = dopisek w `supabase/schema.sql`**
  (idempotentnie: `if not exists`, `drop policy if exists`). Starych skryptów lekcji nie edytujemy.
- Żadnych danych użytkowników w `globalThis` / zmiennych modułu.
- Instrukcje agenta tylko na serwerze (`lib/instructions.ts`). Zwroty blokowane – jeden plik `lib/security/blocked-phrases.ts`.
- `security_events`: tylko rodzaj i krótki powód – nigdy treść rozmowy.
- Błędy dla użytkownika po polsku przez `publicMessage` / `describeProviderError` (`lib/openrouter-config.ts`).

## Sposób pracy

- Rozmawiaj po polsku, prostym językiem. Komentarze w kodzie po polsku.
- Windows/PowerShell: `npm.cmd run dev`, `npm.cmd run build`.
- Po każdej zmianie uruchom `npm run build`, napraw błędy i napisz w 3 punktach: co zrobiłeś i jak to sprawdzić w przeglądarce.
- Zmieniaj tylko to, o co proszono. Nie usuwaj istniejących funkcji z poprzednich lekcji.
- Zmiana zachowania widocznego dla użytkownika = aktualizacja `docs/uzytkownik/`; zmiana mapy/zasad = `docs/techniczne/`.
