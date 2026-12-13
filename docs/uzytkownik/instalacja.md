# Instalacja

Od zera do działającej aplikacji: najpierw na swoim komputerze (localhost), potem opcjonalnie w internecie (Vercel).

## 1. Czego potrzebujesz

| Co | Po co |
|---|---|
| **Node.js 22 LTS** (sprawdzone na 22.23) | uruchamia aplikację; sprawdź: `node -v` |
| **Git** | pobranie kodu |
| Konto **OpenRouter** + klucz API (z doładowanym saldem) | model językowy, embeddingi, obrazy |
| Konto **Supabase** (darmowy plan wystarczy) | baza danych i logowanie |
| (opcjonalnie) konto **Vercel** podpięte do GitHuba | publikacja i poranne podsumowanie (cron) |

## 2. Kod i biblioteki

```powershell
git clone https://github.com/sebastiankozub/nextjs-agent.git laba-agent
```

```powershell
cd laba-agent
```

```powershell
npm.cmd ci
```

`npm ci` instaluje **dokładnie** wersje z `package-lock.json` (wersje w `package.json` są przypięte – bez `^`).

## 3. Baza danych (Supabase)

1. Utwórz projekt w Supabase. Zapisz adres projektu oraz klucze **publishable** i **secret** (Settings → API Keys).
2. **SQL Editor** → wklej całą zawartość pliku [`supabase/schema.sql`](../../supabase/schema.sql) → **Run**.
3. Sprawdź w Table Editor, że jest 13 tabel (m.in. `conversations`, `progress_entries`, `admin_documents`) i każda ma
   włączony RLS. Skrypt można bezpiecznie uruchomić ponownie – tworzy tylko to, czego brakuje (także w starszej bazie).

4. Authentication → Sign In / Providers: włącz **Email**. (Opcjonalnie **Google** – wymaga klienta OAuth w Google Cloud.)
5. Authentication → URL Configuration: **Site URL** = `http://localhost:3000` (później adres z Vercela),
   **Redirect URLs** = `http://localhost:3000/auth/callback` oraz `https://<twoja-aplikacja>.vercel.app/auth/callback`.

## 4. Plik `.env.local`

Skopiuj wzór i uzupełnij wartości w edytorze (plik nie trafia do gita):

```powershell
Copy-Item .env.example .env.local
```

| Wymagane | Opis |
|---|---|
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | klucz i model czatu (np. `google/gemini-…`) |
| `OPENROUTER_EMBEDDING_MODEL` | zostaw `openai/text-embedding-3-small` (pasuje do `vector(1536)`) |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | adres i klucz secret (tylko serwer) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ten sam adres i klucz publishable |
| `ADMIN_EMAILS` | Twój e-mail – dostęp do panelu i dokumentów firmy |

Pozostałe (limity agenta, `CRON_SECRET`, `WEBHOOK_SECRET`, `RATE_LIMIT_PER_HOUR`, `DAILY_TOKEN_LIMIT`, `NEXT_PUBLIC_SITE_URL` …)
mają opis i wartości domyślne w `.env.example`. Sekrety: min. 20 znaków, litery i cyfry, każdy inny.

## 5. Uruchomienie

```powershell
npm.cmd run dev
```

Otwórz http://localhost:3000 → „Zaloguj się” → załóż konto (e-mail + hasło, min. 8 znaków).
Szybki test: w czacie napisz „Przebiegłem dziś 5 km”, potem otwórz **Postępy**.
Jak korzystać dalej – [korzystanie.md](korzystanie.md).

## 6. Publikacja na Vercelu (opcjonalnie)

1. Wypchnij kod na GitHub, w Vercelu: Add New → Project → wybierz repozytorium.
2. Settings → Environment Variables: wpisz te same zmienne co w `.env.local` (oraz `CRON_SECRET`, `APP_URL`, `NEXT_PUBLIC_SITE_URL`).
3. Deploy. Dopisz adres aplikacji w Supabase (punkt 3.5).
4. Poranne podsumowanie uruchamia się samo codziennie o **05:00 UTC** (`vercel.json`). Vercel sam dołącza `CRON_SECRET`.
   Test ręczny: `npm.cmd run briefing:prod`.
