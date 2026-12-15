# Architektura i mapa kodu

Dla agentów i programisty. Jak korzystać z aplikacji – [`docs/uzytkownik/`](../uzytkownik/README.md).
Zasady bezpieczeństwa – [`bezpieczenstwo.md`](bezpieczenstwo.md).

**Stos:** Next.js 16 (App Router) · AI SDK 7 (`ai`) · `@openrouter/ai-sdk-provider` · Supabase (Postgres + pgvector + Auth) · Vercel (hosting, cron).
**Produkt:** StepByStep – asystent rozwoju osobistego (`PRODUKT.md`, stałe w `lib/product.ts`).
W kodzie zostały nazwy z wcześniejszych lekcji (np. `STUDIO_NOVA_BASE`, dokumenty „Studio Nova” w lekcji 6) – to historia, nie błąd.

## Mapa projektu

| Obszar | Gdzie |
|---|---|
| Konfiguracja modeli i błędy dostawcy | `lib/openrouter-config.ts` (`getOpenRouterConfig`, `getEmbeddingConfig`, `publicMessage`) |
| Instrukcje agenta, limity pętli | `lib/instructions.ts` (`CHAT_AGENT_INSTRUCTIONS`, `readAgentLimits`) |
| Endpoint agenta (sesja → tryb) | `app/api/agent/route.ts` → `lib/agent-chat.ts` (chat), `lib/analysis/agent-analyze.ts` (analyze) |
| Czat – części serwera | `lib/chat/` (`tools.ts` lista narzędzi, `tool-guard.ts` limity, `answer.ts` narzędzie `odpowiedz`, `progress.ts` strumień, `task.ts`, `request.ts`) |
| Czat – interfejs | `app/chat.tsx` (nagłówek, menu, tryby), `app/chat-panel.tsx`, `app/chat/*` (lista, kompozytor, źródła, hooki) |
| Narzędzia agenta | `lib/tools/` (plik na narzędzie, wspólne `http.ts`, eksport `index.ts`) |
| Analiza wiadomości i zdjęć dokumentów | `lib/analysis/analysis.ts`, `lib/analysis/analysis-run.ts`, `lib/analysis/analyze-image-run.ts`, `lib/analysis/documents.ts` (rejestr typów – **to nie baza wiedzy**), UI `app/analysis.tsx` |
| Obrazy | `lib/images.ts` (formaty, 4 MB), `lib/image-gen.ts` (wspólne generowanie), `app/api/image/route.ts` |
| Rozmowy, tytuły | `lib/conversations.ts`, `lib/conversation-title.ts`, `lib/chat/conversation-title-job.ts`, `/history` |
| Profil i onboarding | `lib/profile.ts`, `lib/onboarding.ts` (`trackParam`), `/profile`, `/api/profile` |
| Dziennik postępów | tabela `progress_entries`, `lib/progress.ts`, `lib/progress-stats.ts`, narzędzie `lib/tools/postepy.ts`, `/postepy`. Profil trzyma tylko CO śledzimy, liczby są wyłącznie w dzienniku. Kolumna `item` = element hobby (utwór, trasa…): osobny wpis i wykres na element (`buildCards`), w profilu lista `<hobby> – lista (<rodzaj>)` (`parseItemList`, dopisuje `trackParam`). Plan: `docs/plan-dziennik-postepow.md` |
| Notatki | tabela `notes`, `lib/notes.ts`, `lib/tools/notatki.ts` |
| Osobista baza wiedzy (RAG) | `lib/knowledge/knowledge.ts`, `lib/knowledge/knowledge-http.ts`, `/upload` („Moje dokumenty”), `/api/knowledge` |
| Baza wiedzy firmy | `admin_documents`/`admin_chunks`, `/baza-firmy` („Dokumenty firmy”), `/api/knowledge/admin*` |
| Misje (lekcja 8) | `lib/missions/missions*.ts`, `lib/missions/mission-*.ts`, `/misje`, `/api/missions*` (raport, porównanie, rozmowa o pracę) |
| Sortowanie maili (lekcja 8) | `lib/triage/triage.ts`, `lib/triage/triage-shared.ts`, `/email-triage`, `/api/triage` |
| Asystent podróży (lekcja 4) | `lib/travel/travel.ts`, `lib/travel/travel-sources.ts`, `/dashboard`, `/api/dashboard*` |
| Poranne podsumowanie (cron) | `lib/briefing/briefing.ts`, ustawienia `lib/briefing/briefing-config.ts`, prasówka `lib/tools/prasowka*.ts`, `app/api/cron/morning/route.ts`, `vercel.json` (05:00 UTC) |
| Webhook | `app/api/webhook/route.ts`, `lib/briefing/webhook.ts`, `lib/briefing/webhook-schema.ts` (typy `nowa_opinia`, `nowe_zlecenie`), zapis `lib/briefing/briefings-store.ts`, `/briefings` |
| Bezpieczeństwo | `lib/security/*`, `lib/auth.ts`, `lib/admin.ts`, `lib/briefing/automation-auth.ts`, `lib/reply-signature.ts`, `lib/safe-return-path.ts` |
| Panel administratora | `app/admin/*`, `lib/admin-panel/*` |
| Supabase | `lib/supabase/supabase.ts` (secret), `lib/supabase/supabase-server.ts`, `lib/supabase/supabase-browser.ts`, `lib/supabase/supabase-proxy.ts`, `lib/supabase/supabase-config.ts`, `proxy.ts` |
| Logowanie | `/login`, `app/auth/callback`, `app/auth/google` (Google OAuth, PKCE) |
| Wygląd | `lib/theme.ts` (style), `app/theme-picker.tsx`, `app/theme-toggle.tsx`, `lib/brand.tsx`, `lib/fonts.ts`, `app/globals.css` |
| Strona powitalna, rolka, ikony | `app/landing/*`, `/rolka`, `app/opengraph-image.tsx`, `app/manifest.ts`, `app/icon.svg` |
| Schemat bazy | **`supabase/schema.sql`** – pełny, idempotentny. `baza.sql` i `docs/lekcja-*.sql` to archiwum lekcji |

## Endpoint agenta `/api/agent`

Jeden endpoint z polem `mode`. Najpierw sesja (401) i `checkRateLimit`, potem tryb:

| Tryb | Kto używa | Co zwraca |
|---|---|---|
| `chat` → `lib/agent-chat.ts` | przycisk **Czat** | strumień postępu (narzędzia, źródła, obraz) + **tylko sprawdzona treść odpowiedzi** |
| `analyze` → `lib/analysis/agent-analyze.ts` | **Sprawdź wiadomość** | JSON bez strumienia i narzędzi: `{ message }` → kategoria, priorytet, szkic, `needs_review`; `{ image }` → `header` + `body` dokumentu |

Oba tryby dzielą `analysisSchema`, `validateAnalysis`, `buildChatReply`. Stare `/api/chat`, `/api/analyze`, `/api/analyze-image` nie istnieją.

### Jedna tura czatu

1. Serwer sprawdza sesję, limit, wiadomości i zdjęcia (typ, rozmiar), filtr wejścia.
2. `streamText` wysyła modelowi rozmowę i narzędzia. `toolChoice: "required"` – model w każdym kroku woła narzędzie.
3. Ostatni krok: narzędzie `odpowiedz` (schemat analizy) → `validateAnalysis` → `buildChatReply`. Wolny tekst modelu jest odfiltrowany.
4. Limity z `readAgentLimits` (`AGENT_*` w `.env.example`). Każde narzędzie idzie przez strażnika (`lib/chat/tool-guard.ts`):
   limity kroków/wywołań/czasu, bez powtarzania nieudanych wywołań. Na końcu dostępne jest tylko `odpowiedz` (`prepareStep`).
   Po twardym limicie: „Zatrzymałem się po N krokach” + ustalenia. „Stop” przerywa zadanie na serwerze (`req.signal`).
5. Odpowiedź przechodzi filtr wyjścia, jest zapisywana i wysyłana z podpisem `replySig`.

**Dlaczego tak:** Zod sprawdza kompletny obiekt, a strumień pokazuje tekst przed sprawdzeniem. Dlatego na żywo idą tylko
kroki, etykiety narzędzi i źródła, a sama odpowiedź – po walidacji.

## Narzędzia czatu (`lib/chat/tools.ts`)

| Narzędzie | Co robi | Źródło danych |
|---|---|---|
| `wyszukajWInternecie` | osobne wywołanie modelu z `openrouter.tools.webSearch` | wyszukiwarka po stronie OpenRoutera (`lib/web-search.ts`) |
| `pogoda` | miasto, data, godzina | Open-Meteo |
| `waluty` | kurs średni vs PLN, przeliczenia | NBP (tabele A i B) |
| `swieta` | dni wolne kraju | Nager.Date |
| `wikipedia` | streszczenie + link | polska Wikipedia |
| `kalkulator` | działania na argumentach (bez wykonywania kodu) | – |
| `czas`, `strefaCzasowa`, `przeliczCzas` | data, strefy IANA, przeliczanie godzin | zegar serwera, Open-Meteo |
| `dniRobocze` | dni robocze bez weekendów i świąt | Nager.Date |
| `firma` | dane po NIP / REGON / rachunku | Biała lista VAT (MF) |
| `notatki` | zapisz / pokaż | tabela `notes` (RLS) |
| `postepy` | zapis i odczyt wyników | tabela `progress_entries` (RLS) |
| `searchKnowledge` | fragmenty z osobistej i firmowej bazy wiedzy | pgvector (`match_chunks`, `match_admin_chunks`) |
| `zapiszProfil` | fakty o użytkowniku | tabela `user_profiles` (RLS) |
| `diagnostyka` | model, narzędzia, limity, zmienne tylko tak/nie | – |
| `kursKrypto` | cena w PLN/USD, zmiana 24 h | CoinGecko (opcjonalnie `COINGECKO_DEMO_API_KEY`) |
| `generujObraz` | obraz w czacie (maks. 1 na odpowiedź, ma własny `checkRateLimit`) | `OPENROUTER_IMAGE_MODEL` |
| `odpowiedz` | jedyna droga odpowiedzi do użytkownika | – |

Narzędzia z publicznym API zwracają tylko potrzebne pola oraz `zrodlo` i `pobrano`. Gdy API nie odpowiada
(`AGENT_TOOL_TIMEOUT_SECONDS`, wolne narzędzia `AGENT_SLOW_TOOL_TIMEOUT_SECONDS`) – czytelny `blad` zamiast błędu aplikacji.

**Nowe narzędzie:** plik w `lib/tools/`, eksport w `lib/tools/index.ts`, wpis w `buildChatTools`, etykieta w `app/chat/tool-labels.tsx`.
Płatne/modelowe → `checkRateLimit` i `recordUsage`.

## Baza wiedzy (RAG)

- Tabele `documents` + `chunks` (osobiste, `vector(1536)`, `match_chunks`) i `admin_documents` + `admin_chunks` (firmowe).
- Ten sam model embeddingów (`OPENROUTER_EMBEDDING_MODEL`) do zapisu i do pytań. **Zmiana modelu = ponowne wgranie dokumentów**
  (i zmiana `1536` w `supabase/schema.sql`, jeśli długość wektora inna).
- Próg podobieństwa: `KNOWLEDGE_MIN_SIMILARITY` w `lib/knowledge/knowledge.ts` (dobór: `scripts/proba-podobienstwa.mjs`).
- Na pytania o firmę agent odpowiada tylko z fragmentów, podaje „📎 Źródło: …”, a gdy brak danych – mówi to wprost.
  Nie uzupełnia z internetu ani z własnej wiedzy.

## Analiza zdjęć dokumentów

Dwa kroki: (1) model rozpoznaje typ i wypełnia `header`, (2) serwer bierze schemat i instrukcję typu z `DOCUMENT_TYPES`
(`lib/analysis/documents.ts`), model wypełnia `body`. Potem kontrole serwera (e-mail, telefon, NIP, suma paragonu) i końcowe `needs_review`.
**Nowy typ dokumentu** = nowy wpis w `DOCUMENT_TYPES`; endpoint i panel bez zmian.

## Asystent podróży `/dashboard`

Karty (pogoda, waluty, święta, Wikipedia, czas) wołają `execute` tych samych narzędzi co agent (`lib/travel/travel-sources.ts`), bez modelu.
Każda karta to osobne `GET /api/dashboard?zrodlo=…` (limit 15 s). Nigdy danych zastępczych. Podsumowanie (`/api/dashboard/summary`)
i porównanie dwóch miast (`/api/dashboard/compare`) – tylko z kart OK, a tekst mówi, którego źródła zabrakło.

## Lekcje i decyzje

Historia decyzji jest w opisach lekcji (`docs/lekcja-*`), zwłaszcza przepływy agentów: [`../lekcja-08-przeplywy-agentow.md`](../lekcja-08-przeplywy-agentow.md).
