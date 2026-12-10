# AGENTS.md — zasady pracy w projekcie laba-agent

Chatbot Studio Nova z kursu LABA (Agenci AI). Next.js 16 (App Router) + AI SDK 7 + OpenRouter + Supabase.
Projekt rozwijany lekcja po lekcji — opisy oddanych lekcji są w `docs/`.

## Zanim napiszesz kod

- **Nie pisz z pamięci.** API AI SDK sprawdzaj w `node_modules/ai/docs/` (np. `03-ai-sdk-core/30-embeddings.mdx`),
  a dostawcę w typach `node_modules/@openrouter/ai-sdk-provider/dist/index.d.ts`. Wersje są przypięte w `package.json`.
- Next.js 16 różni się od starszych wersji — w razie wątpliwości czytaj `node_modules/next/dist/docs/`.
- **Nie czytaj i nie wypisuj wartości z `.env.local`.** Nazwy zmiennych są w `.env.example`.
  Nowa zmienna = wpis w `.env.example` (bez prawdziwej wartości).

## Bezpieczeństwo

- Z bazą łączy się **wyłącznie serwer**. Dane użytkownika (rozmowy, wiadomości, profil, baza wiedzy) – klientem
  zalogowanej osoby `getUserDb()` z `lib/supabase-server.ts` (klucz publishable + sesja, pilnuje RLS).
  `lib/supabase.ts` (`getSupabase()`, klucz secret, omija RLS) – tylko tam, gdzie świadomie trzeba (np. skrypty).
- **Konta użytkowników: Supabase Auth** (lekcja 7, `@supabase/ssr`). Klienci: `lib/supabase-server.ts` (serwer),
  `lib/supabase-browser.ts` (tylko /login), odświeżanie sesji: `proxy.ts` → `lib/supabase-proxy.ts`.
  Zmienne `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable może trafić do przeglądarki).
- **Tożsamość ustala tylko serwer**: `getSessionUser()` z `lib/auth.ts` (`getClaims()` – weryfikacja podpisu tokenu).
  Nigdy z formularza, adresu strony ani od modelu.
- **Każdy endpoint najpierw sprawdza sesję** (`getSessionUser()`) i bez niej zwraca **401** (`NO_SESSION_MESSAGE`)
  — zanim dotknie bazy albo modelu. Strony bez sesji → `redirect("/login")`.
- **Świadome wyjątki (lekcja 9 – automatyzacja):**
  1. **Tabela `briefings` korzysta z klucza secret** (`getSupabase()`). Briefingi i reakcje na webhooki są wspólne,
     bez `user_id` – harmonogram i webhook nie są niczyim kontem. RLS włączony bez polityk, więc przeglądarka nie ma
     do niej dostępu; zapis i odczyt tylko na serwerze. Rozmów, wiadomości, profili i bazy wiedzy nadal NIE czytamy kluczem secret.
  2. **Endpointy dla automatu (`/api/cron/*`, `/api/webhook`) sprawdzają sekret zamiast zalogowanej osoby**:
     nagłówek `Authorization: Bearer <CRON_SECRET | WEBHOOK_SECRET>` przez `hasValidSecret()` z `lib/automation-auth.ts`.
     Brak/niezgodny sekret → **401**, zanim ruszą dane, model albo baza. Sekretu nigdy w adresie URL ani w logach.
     `proxy.ts` nie przekierowuje `/api/*` na /login (automat nie ma ciasteczek).
  Agent niczego nie wysyła na zewnątrz – wyniki to wpisy w `briefings`, które czyta człowiek.
  3. **Tabele `api_usage` i `security_events` (lekcja 10) – tylko klucz secret** (`getSupabase()`), RLS włączony bez polityk
     (przeglądarka ani nie odczyta, ani nie skasuje). Zapis/odczyt wyłącznie w `lib/security/` (`rate-limit.ts`, `usage.ts`,
     `events.ts`, `admin-report.ts`) i dopiero PO sprawdzeniu sesji (panel – po `isAdmin()`).
  4. **Baza wiedzy firmy (lekcja 10): `admin_documents` / `admin_chunks`.** Lista, import i usuwanie kluczem secret –
     tylko w `/api/knowledge/admin*` (`lib/knowledge-http.ts`) po `isAdmin()` z `lib/admin.ts` (e-mail z sesji w `ADMIN_EMAILS`).
     Wyszukiwanie (`searchKnowledge`) – klientem zalogowanej osoby (polityka „zalogowani czytają”, `match_admin_chunks`).
     SQL: `docs/lekcja-10-baza-wiedzy-firmy.sql` (też w `baza.sql`). Osobista baza (`documents`/`chunks`) bez zmian.
  5. **Panel administratora (lekcja 11): `/admin/dashboard`, `/admin/users`, `/admin/security`** (rama `app/admin/admin-shell.tsx`).
     Każda strona: `getAdminContext()` z `lib/admin-panel/guard.ts` (sesja → `isAdmin()`), dopiero potem dane z `lib/admin-panel/data.ts`
     (klucz secret): `api_usage`, `security_events`, Supabase Auth Admin API (lista kont, blokada) i z `conversations`
     **wyłącznie kolumny `user_id`, `created_at`** (liczby rozmów) – nigdy tytułów ani wiadomości; tak samo z `progress_entries`
     (metryka „Dziennik postępów”) – bez hobby, nazw parametrów i wartości. Bez usuwania kont i podglądu rozmów.
     Blokada: akcja serwera `app/admin/users/actions.ts` (sesja, `isAdmin`, UUID, nie siebie, nie adres z `ADMIN_EMAILS`
     sprawdzony na koncie z Supabase) → `ban_duration` Supabase Auth → wpis w `security_events` („blokada konta” / „odblokowanie konta”).
     Działa od razu dla modelu: `checkRateLimit` sprawdza `banned_until` (403); strony – po wygaśnięciu tokenu sesji.
     Koszty to szacunek: tokeny × ceny z `lib/admin-panel/prices.ts` (null = „brak danych”).
- Podpis odpowiedzi asystenta: `lib/reply-signature.ts` (klucz wyprowadzony z `SUPABASE_SECRET_KEY`).
- **Dane użytkownika nie żyją w pamięci serwera** (lekcja 10). Notatki agenta: tabela `notes` (`lib/notes.ts`,
  narzędzie `lib/tools/notatki.ts`) – zapis i odczyt klientem zalogowanej osoby `getUserDb()`, nigdy kluczem secret.
  Czyje to dane, ustala sesja sprawdzona na serwerze, nie model (narzędzia nie przyjmują identyfikatora użytkownika).
  Żadnych `globalThis`/zmiennych modułu na dane użytkowników – na Vercelu są wspólne dla wszystkich kont.
- RLS na wszystkich tabelach zostaje włączony. Polityki „tylko własne wiersze” (`user_id = auth.uid()`) dla roli
  `authenticated`; `user_id` wpisuje baza – nigdy nie przyjmujemy go z przeglądarki ani od modelu. Brak polityk dla `anon`.
- Instrukcje agenta żyją tylko na serwerze (`lib/instructions.ts`).
- **Warstwy ochrony (lekcja 10, W2)** – dodatek do logowania i RLS, nie zamiennik. Kolejność w każdym endpoincie z modelem:
  sesja → `checkRateLimit(user, endpoint)` (`lib/security/rate-limit.ts`, `RATE_LIMIT_PER_HOUR`, domyślnie 50; 429 z minutami;
  licznik nieczytelny → odmowa) → walidacja → model. Nowe miejsce z modelem/płatną usługą = też `checkRateLimit`.
  Cron i webhook bez tego limitu (chroni je sekret).
  - Wejście: `lib/security/input-guard.ts`, lista zwrotów w JEDNYM pliku `lib/security/blocked-phrases.ts`
    (czat: ostatnia wiadomość odrzucana, starsze odrzucone pomijane; dokumenty obu baz wiedzy).
  - Wyjście: `lib/security/output-filter.ts` (`containsLeak`: znacznik LABA-TEST-01 albo >80 znaków instrukcji, bez przykładów w „…”).
    Czat: odpowiedź zbierana w całości, sprawdzana przed wysłaniem i zapisem; części narzędzi w strumieniu też (`lib/chat/progress.ts`).
    Analiza: wynik sprawdzany przed wysłaniem. Zapisy narzędzi (notatki, profil) – tekst z przeciekiem nie jest zapisywany.
- **Tokeny, limit dzienny i zdarzenia (lekcja 10, W3)**:
  - `api_usage`: jeden wiersz na wywołanie użytkownika (zapisuje `checkRateLimit`); endpoint woła zaraz potem
    `bindUsageRow(limit.usageId, user)` (`lib/security/usage.ts`). Każde wywołanie modelu dopisuje do tego wiersza nazwę modelu
    i tokeny z AI SDK: `onStepEnd: recordStepUsage` w `generateText`/`streamText` (czat – każdy krok), `recordUsage(model, result.usage)`
    po `embed`/`embedMany`/`generateImage`. Liczb nie szacujemy. Nowe wywołanie modelu = też jedno z tych.
  - Limit dzienny: `DAILY_TOKEN_LIMIT` (domyślnie 10000) tokenów (wejście + wyjście) na osobę, dzień od północy Europe/Warsaw
    (`lib/security/limit-decision.ts`), sprawdzany w `checkRateLimit` obok godzinowego, osobno od niego.
  - `security_events` (`logSecurityEvent`, `lib/security/events.ts`): odrzucone wejście, odrzucony dokument, zatrzymana odpowiedź,
    limit godzinowy, limit dzienny, brak dostępu. Tylko rodzaj i krótki powód – **nigdy treść rozmowy ani odrzuconej wiadomości**.
    Limity: najwyżej jeden wpis na 10 minut dla osoby i rodzaju limitu.
  - Panel `/admin/security` (logi 50 ostatnich, alerty limitów dziś, top tokenów dziś): `isAdmin()` na serwerze PRZED odczytem danych,
    inni widzą „Brak dostępu” (i to też jest zdarzenie). Link „Bezpieczeństwo” w menu czatu tylko dla administratora.
- Błędy dla użytkownika: po polsku, przez `publicMessage` / `describeProviderError` z `lib/openrouter-config.ts`
  (bez kluczy, szczegóły tylko w dev).

## Mapa projektu

| Co | Gdzie |
|---|---|
| Konfiguracja modeli (rozmowa, embeddingi) i błędy dostawcy | `lib/openrouter-config.ts` (`getOpenRouterConfig`, `getEmbeddingConfig`) |
| Połączenie z bazą | `lib/supabase.ts`; rozmowy: `lib/conversations.ts` |
| Endpoint agenta (sesja → tryb) | `app/api/agent/route.ts` → `lib/agent-chat.ts` (chat), `lib/agent-analyze.ts` (analyze) |
| Narzędzia agenta | `lib/tools/` (plik na narzędzie, wspólne `http.ts`); lista narzędzi czatu: `lib/chat/tools.ts`, strażnik limitów: `lib/chat/tool-guard.ts` |
| Instrukcja agenta | `lib/instructions.ts` (`CHAT_AGENT_INSTRUCTIONS`, `STUDIO_NOVA_BASE`) |
| Analiza zdjęć dokumentów (lekcja 3) | `lib/documents.ts` — **to nie jest baza wiedzy** |
| Baza wiedzy / RAG (lekcja 6) | `lib/knowledge.ts`, strona `/upload` |
| Dziennik postępów | tabela `progress_entries` (RLS, `getUserDb()`), `lib/progress.ts`, liczenie `lib/progress-stats.ts`, narzędzie `lib/tools/postepy.ts`, strona `/postepy`, test `npm run test:progress`. Profil trzyma tylko CO śledzimy (`trackParam` w `lib/onboarding.ts`), liczby są wyłącznie w dzienniku |
| Poranny briefing (lekcja 9) | `lib/briefing.ts`, **ustawienia (miasto, waluty, krypto, sekcje AI): `lib/briefing-config.ts`**, prasówka RSS `lib/tools/prasowka.ts` (`PRASOWKA_TEMAT`), endpoint `app/api/cron/morning/route.ts`, test `npm run briefing:test`, SQL `baza.sql` |
| Webhook i historia (lekcja 9) | `app/api/webhook/route.ts` + `lib/webhook.ts` (sekret `WEBHOOK_SECRET`, 401 → 400 → rezerwacja po `event_id` → model; typy zdarzeń z własnymi polami i instrukcją: `nowa_opinia` (ogólna), `nowe_zlecenie`), zapis/odczyt `lib/briefings-store.ts`, strona `/briefings` (`app/briefings/page.tsx`, tylko zalogowani), testy `npm run webhook:test`, `:bad-secret`, `:bad-data` |

## Baza wiedzy (RAG)

- Tabele `documents` i `chunks` (kolumna `embedding vector(1536)`) + funkcja `match_chunks` w Supabase (pgvector).
- Ten sam model embeddingów (`OPENROUTER_EMBEDDING_MODEL`) do zapisu fragmentów i do pytań.
- Na pytania o firmę agent odpowiada tylko z fragmentów z `searchKnowledge`, podaje „📎 Źródło: …”,
  a gdy brak danych — mówi to wprost. Nie uzupełnia z internetu (`web_search`) ani z własnej wiedzy.

## Sposób pracy

- Rozmawiaj po polsku, prostym językiem. Komentarze w kodzie po polsku.
- Windows/PowerShell: `npm.cmd run dev`, `npm.cmd run build`.
- Po każdej zmianie uruchom `npm run build`, napraw błędy i napisz w 3 punktach: co zrobiłeś
  i jak to sprawdzić w przeglądarce.
- Zmieniaj tylko to, o co proszono. Nie usuwaj istniejących funkcji z poprzednich lekcji.
