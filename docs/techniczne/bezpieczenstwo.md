# Zasady bezpieczeństwa – pełna wersja (dla agentów i programisty)

Skrót najważniejszych zasad jest w [`AGENTS.md`](../../AGENTS.md). Tu są szczegóły i świadome wyjątki.
**Przeczytaj przed zmianą endpointu, zapytania do bazy, narzędzia agenta albo strony administratora.**

## Połączenie z bazą

- Z bazą łączy się **wyłącznie serwer**.
- Dane użytkownika (rozmowy, wiadomości, profil, osobista baza wiedzy, notatki, dziennik postępów, wyniki misji) –
  klientem zalogowanej osoby `getUserDb()` z `lib/supabase/supabase-server.ts` (klucz publishable + sesja, pilnuje RLS).
- `getSupabase()` z `lib/supabase/supabase.ts` (klucz secret, **omija RLS**) – tylko w świadomych wyjątkach niżej i w skryptach.
- Klienci Supabase Auth (`@supabase/ssr`): `lib/supabase/supabase-server.ts` (serwer), `lib/supabase/supabase-browser.ts` (tylko `/login`),
  odświeżanie sesji: `proxy.ts` → `lib/supabase/supabase-proxy.ts`. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` może trafić do przeglądarki.
- RLS włączony na **wszystkich** tabelach. Polityki „tylko własne wiersze” (`user_id = auth.uid()`) dla roli `authenticated`;
  `user_id` wpisuje baza – nigdy nie przyjmujemy go z przeglądarki ani od modelu. Brak polityk dla `anon`.

## Tożsamość i sesja

- Tożsamość ustala tylko serwer: `getSessionUser()` z `lib/auth.ts` (`getClaims()` – weryfikacja podpisu tokenu).
  Nigdy z formularza, adresu strony ani od modelu. Narzędzia agenta nie przyjmują identyfikatora użytkownika.
- **Każdy endpoint najpierw sprawdza sesję** i bez niej zwraca **401** (`NO_SESSION_MESSAGE`) – zanim dotknie bazy albo modelu.
  Strony bez sesji → `redirect("/login")`. Bez logowania działają tylko `/` (strona powitalna), `/login`, `/auth/*`, `/rolka`.
- Administrator = e-mail z sesji na liście `ADMIN_EMAILS` (`isAdmin()` z `lib/admin.ts`). Rolę sprawdzamy **przed** odczytem danych.

## Świadome wyjątki (klucz secret)

1. **`briefings`** (lekcja 9) – wspólne, bez `user_id` (harmonogram i webhook nie są niczyim kontem). RLS bez polityk.
   Strona `/briefings` tylko dla administratora (pozostali: „Brak dostępu” + wpis w `security_events`).
2. **Endpointy automatu `/api/cron/*`, `/api/webhook`** sprawdzają sekret zamiast osoby: nagłówek
   `Authorization: Bearer <CRON_SECRET | WEBHOOK_SECRET>` przez `hasValidSecret()` z `lib/briefing/automation-auth.ts`.
   Zły/brak sekretu → **401** przed danymi i modelem. Sekretu nigdy w adresie URL ani w logach.
   `proxy.ts` nie przekierowuje `/api/*` na /login. Agent niczego nie wysyła na zewnątrz – wyniki to wpisy w `briefings`.
3. **`api_usage`, `security_events`** (lekcja 10) – RLS bez polityk. Zapis/odczyt tylko w `lib/security/`
   (`rate-limit.ts`, `usage.ts`, `events.ts`, `admin-report.ts`) i dopiero po sprawdzeniu sesji (panel – po `isAdmin()`).
4. **Baza wiedzy firmy `admin_documents` / `admin_chunks`** (lekcja 10). Lista, import, usuwanie – kluczem secret tylko
   w `/api/knowledge/admin*` (`lib/knowledge/knowledge-http.ts`) po `isAdmin()`. Wyszukiwanie (`searchKnowledge`) – klientem
   zalogowanej osoby (polityka „zalogowani czytają”, `match_admin_chunks`). Osobista baza (`documents`/`chunks`) bez zmian.
5. **Panel administratora** (lekcja 11): `/admin/dashboard`, `/admin/users`, `/admin/security` (rama `app/admin/admin-shell.tsx`).
   Każda strona: `getAdminContext()` z `lib/admin-panel/guard.ts` (sesja → `isAdmin()`), potem dane z `lib/admin-panel/data.ts`:
   `api_usage`, `security_events`, Supabase Auth Admin API (lista kont, blokada) i z `conversations` / `progress_entries`
   **wyłącznie kolumny `user_id`, `created_at`** (liczby) – nigdy tytułów, wiadomości, hobby ani wartości.
   Bez usuwania kont i bez podglądu rozmów.
   - Blokada: akcja serwera `app/admin/users/actions.ts` (sesja, `isAdmin`, UUID, nie siebie, nie adres z `ADMIN_EMAILS`)
     → `ban_duration` w Supabase Auth → wpis w `security_events`. `checkRateLimit` sprawdza `banned_until` (403) od razu;
     strony – po wygaśnięciu tokenu sesji.
   - Koszty to szacunek: tokeny × ceny z `lib/admin-panel/prices.ts` (`null` = „brak danych”).

Rozmów, wiadomości, profili i osobistych baz wiedzy **nigdy** nie czytamy kluczem secret.

## Dane w pamięci serwera

Żadnych `globalThis` ani zmiennych modułu z danymi użytkowników – na Vercelu są wspólne dla wszystkich kont.
Notatki agenta: tabela `notes` (`lib/notes.ts`, narzędzie `lib/tools/notatki.ts`) przez `getUserDb()`.
Wyjątek bez danych osobowych: pamięć kursów NBP (`AGENT_NBP_CACHE_MINUTES`).

## Warstwy ochrony (lekcja 10) – dodatek do logowania i RLS

Kolejność w każdym endpoincie z modelem:
**sesja → `checkRateLimit(user, endpoint)` → `bindUsageRow(limit.usageId, user)` → walidacja → model.**

- `lib/security/rate-limit.ts`: `RATE_LIMIT_PER_HOUR` (domyślnie 50; 429 z minutami) i `DAILY_TOKEN_LIMIT`
  (domyślnie 10000 tokenów wejście+wyjście na osobę, doba od północy Europe/Warsaw, `lib/security/limit-decision.ts`).
  Licznik nieczytelny → odmowa. Nowe miejsce z modelem/płatną usługą = też `checkRateLimit`. Cron i webhook bez limitu (chroni je sekret).
- Wejście: `lib/security/input-guard.ts`, lista zwrotów w JEDNYM pliku `lib/security/blocked-phrases.ts`
  (czat: ostatnia wiadomość odrzucana, starsze odrzucone pomijane; dokumenty obu baz wiedzy).
- Wyjście: `lib/security/output-filter.ts` (`containsLeak`: znacznik `LABA-TEST-01` albo >80 znaków instrukcji).
  Czat: odpowiedź zbierana w całości i sprawdzana przed wysłaniem i zapisem; części narzędzi w strumieniu też (`lib/chat/progress.ts`).
  Zapisy narzędzi (notatki, profil) – tekst z przeciekiem nie jest zapisywany.
- Tokeny: jeden wiersz `api_usage` na wywołanie. Każde wywołanie modelu dopisuje model i tokeny z AI SDK:
  `onStepEnd: recordStepUsage` w `generateText`/`streamText`, `recordUsage(model, result.usage)` po `embed`/`embedMany`/`generateImage`.
  Liczb nie szacujemy.
- `security_events` (`logSecurityEvent`): odrzucone wejście, odrzucony dokument, zatrzymana odpowiedź, limity, brak dostępu.
  Tylko rodzaj i krótki powód – **nigdy treść rozmowy ani odrzuconej wiadomości**. Limity: najwyżej 1 wpis / 10 min / osoba / rodzaj.

## Odpowiedzi i historia czatu

- Instrukcje agenta żyją tylko na serwerze (`lib/instructions.ts`).
- Odpowiedź asystenta z przeglądarki trafia do modelu tylko z poprawnym podpisem HMAC (`lib/reply-signature.ts`,
  klucz wyprowadzony z `SUPABASE_SECRET_KEY`). Bez podpisu – pomijana.
- Wiadomości użytkownika, profil i dane narzędzi są oznaczone jako dane (`<<< >>>`, `neutralizeDelimiters`); webhook w `<zdarzenie>`.
- Odpowiedzi pokazywane jako zwykły tekst (bez markdownu/HTML) – brak XSS i wycieku przez obrazki.
- Błędy dla użytkownika: po polsku, przez `publicMessage` / `describeProviderError` z `lib/openrouter-config.ts`
  (bez kluczy; szczegóły tylko w dev albo przy `SHOW_ERROR_DETAILS=true`).

## Sekrety

- `.env*` poza gitem (wyjątek: `.env.example` – same nazwy). Agent nie czyta i nie wypisuje `.env.local`.
- Nowa zmienna = wpis w `.env.example` bez prawdziwej wartości + wpis w Vercel → Settings → Environment Variables.
