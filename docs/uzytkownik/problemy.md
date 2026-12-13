# Gdy coś nie działa

Na localhost (`npm run dev`) komunikaty błędów zawierają szczegóły. Na produkcji widać ogólny komunikat z **numerem zgłoszenia**
(np. `kod: AUTH, zgłoszenie: K3P9QX`) – pełny opis jest w Vercel → Logs pod tym numerem. Tymczasowo szczegóły włącza
`SHOW_ERROR_DETAILS=true`.

| Objaw | Prawdopodobna przyczyna | Co zrobić |
|---|---|---|
| Ciągle przekierowuje na `/login` | brak `NEXT_PUBLIC_SUPABASE_*` albo zły Site URL | sprawdź `.env.local` i Supabase → Authentication → URL Configuration |
| Logowanie Google wraca z błędem | brak adresu `/auth/callback` w Redirect URLs | dopisz go (localhost i Vercel) |
| „Usługa chwilowo niedostępna (kod: AUTH)” | zły klucz OpenRouter | nowy klucz w `.env.local` / Vercelu |
| Błąd 402 / brak środków | saldo OpenRouter | doładuj konto |
| Model nie odpowiada albo „nie obsługuje narzędzi” | `OPENROUTER_MODEL` bez tool calling | wybierz inny model |
| „Brakuje funkcji match_chunks” | nie uruchomiono `supabase/schema.sql` | [instalacja.md, krok 3](instalacja.md#3-baza-danych-supabase) |
| Asystent nie znajduje nic w dokumentach | inny model embeddingów niż przy wgrywaniu | wgraj dokumenty ponownie |
| „Przekroczono limit… spróbuj za N minut” | limit godzinowy lub dzienny | poczekaj albo podnieś `RATE_LIMIT_PER_HOUR` / `DAILY_TOKEN_LIMIT` |
| Komunikat o „próbie zmiany zasad asystenta” | wiadomość zawiera zwrot z listy blokowanych | zapytaj innymi słowami |
| Nie pojawiają się poranne podsumowania | cron działa tylko na Vercelu; brak `CRON_SECRET` | sprawdź Vercel → Cron Jobs, uruchom `npm.cmd run briefing:prod` |
| „Brak dostępu” w Panelu | e-mail konta nie jest w `ADMIN_EMAILS` | dopisz i zrestartuj / zrób deploy |
| Build się nie udaje po aktualizacji | niezgodne wersje bibliotek | [aktualizacja.md](aktualizacja.md#3-cofanie-wersji-downgrade) |
| Port 3000 zajęty | inny serwer działa | zamknij go albo `npm.cmd run dev -- -p 3001` |
