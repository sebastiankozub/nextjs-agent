# Aktualizacja i cofanie wersji

Trzy rzeczy zmieniają się niezależnie: **kod aplikacji**, **biblioteki (npm)** i **baza danych**. Przy każdej zmianie
pilnuj kolejności: kopia → zmiana → build i testy → sprawdzenie w przeglądarce → publikacja.

## 1. Nowa wersja kodu (z gita)

```powershell
git pull
```

```powershell
npm.cmd ci
```

Potem sprawdź:

- **`.env.example`** – czy doszły nowe zmienne (`git diff HEAD@{1} -- .env.example`). Dopisz je do `.env.local` i do Vercela.
- **`supabase/schema.sql`** – czy się zmienił. Jeśli tak, uruchom go ponownie w Supabase → SQL Editor (tworzy tylko to, czego brakuje).
- `npm.cmd run build` i testy z [skrypty-i-testy.md](../techniczne/skrypty-i-testy.md).

## 2. Aktualizacja bibliotek

Wersje w `package.json` są **przypięte** (bez `^`) – nic nie zmienia się samo. Aktualizuj **jedną grupę naraz**:

```powershell
npm.cmd outdated
```

```powershell
npm.cmd install ai@<wersja> @ai-sdk/react@<wersja> @openrouter/ai-sdk-provider@<wersja> --save-exact
```

| Grupa (aktualizuj razem) | Na co uważać |
|---|---|
| `ai`, `@ai-sdk/react`, `@openrouter/ai-sdk-provider` | muszą pasować do siebie (ta sama główna wersja AI SDK). Zmiany w `streamText`/`generateText` (`toolChoice`, `prepareStep`, `stopWhen`, `onStepEnd`), w `tool()` i w typach wiadomości psują czat, misje i briefing. Czytaj `node_modules/ai/docs/` po instalacji |
| `next`, `react`, `react-dom`, `@types/react*` | Next 16 używa pliku **`proxy.ts`** (dawniej `middleware.ts`) – zejście poniżej 16 wyłącza odświeżanie sesji i ochronę stron. Czytaj `node_modules/next/dist/docs/` |
| `@supabase/supabase-js`, `@supabase/ssr` | logowanie opiera się na `auth.getClaims()` i ciasteczkach z `@supabase/ssr` – starsze wersje mogą tego nie mieć |
| `zod` | schematy narzędzi i odpowiedzi są pisane pod **Zod 4**; zejście do 3 psuje build |
| `recharts` | tylko wykresy (Postępy, Panel) |
| `typescript`, `@types/node` | zwykle bezpieczne; build pokaże błędy typów |

Po każdej grupie: `npm.cmd run build`, testy, krótki test w przeglądarce (logowanie → czat z narzędziem → Postępy → Panel).
Commit **razem** `package.json` i `package-lock.json`.

## 3. Cofanie wersji (downgrade)

| Co cofasz | Jak |
|---|---|
| Kod | `git revert <commit>` (nowy commit cofający) – bezpieczniejsze niż `git reset` |
| Biblioteki | przywróć `package.json` i `package-lock.json` z poprzedniego commitu, potem `npm.cmd ci` |
| Produkcja na Vercelu | Deployments → wybierz poprzednie wdrożenie → **Instant Rollback** (natychmiast, bez builda) |
| Baza danych | zwykle **nie trzeba** – skrypty tylko dodają tabele/kolumny, a starszy kod ich nie używa. Nie kasuj tabel z danymi |

Przed każdą zmianą w bazie zrób kopię: Supabase → Database → Backups (plan płatny) albo eksport tabel (Table Editor → Export CSV).

## 4. Zmiany wymagające dodatkowej pracy

- **Model embeddingów** (`OPENROUTER_EMBEDDING_MODEL`) – stare fragmenty przestają pasować: usuń i wgraj ponownie dokumenty
  (Moje dokumenty i Dokumenty firmy). Inna długość wektora niż 1536 = zmiana w `supabase/schema.sql` (`vector(1536)` i funkcje `match_*`).
- **Model czatu** (`OPENROUTER_MODEL`) – sprawdź, czy obsługuje narzędzia (tool calling) i obrazy; dopisz jego cenę w
  `lib/admin-panel/prices.ts`, żeby Panel liczył koszty.
- **Klucz `SUPABASE_SECRET_KEY`** – zmiana unieważnia podpisy starych odpowiedzi w historii (wcześniejsze odpowiedzi asystenta
  nie trafią do modelu jako kontekst). Rozmowy zostają.
- **Adres aplikacji** – zaktualizuj `APP_URL`, `NEXT_PUBLIC_SITE_URL` i Redirect URLs w Supabase.
