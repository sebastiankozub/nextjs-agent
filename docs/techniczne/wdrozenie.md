# Wdrożenie i CI

Dla agentów i programisty. Instalacja i publikacja krok po kroku – [`docs/uzytkownik/instalacja.md`](../uzytkownik/instalacja.md),
cofanie wersji – [`docs/uzytkownik/aktualizacja.md`](../uzytkownik/aktualizacja.md).

## Jak to działa dziś

| Co | Jak |
|---|---|
| Wdrożenie | **Push / merge do `main` = automatyczny deploy na produkcję (Vercel).** Nie ma osobnej gałęzi produkcyjnej ani ręcznego zatwierdzania. |
| CI | **Brak** (nie ma `.github/workflows`). Vercel tylko buduje (`next build`) – testów nie uruchamia nikt poza nami. |
| Baza danych | **Lokalnie i na produkcji ta sama baza Supabase.** Dane testowe z localhost lądują w produkcji, a zmiana schematu działa od razu dla obu. |
| Zmienne | Osobno: `.env.local` (lokalnie) i Vercel → Settings → Environment Variables (produkcja). Wartości mogą się różnić (np. `DAILY_TOKEN_LIMIT`). |

## Zasady dla agenta

- **Push do `main` tylko na wyraźną prośbę użytkownika** – to jest wdrożenie na produkcję, nie „zapis kodu”.
- Przed każdym pushem do `main`, skoro nie ma CI: `npm run build` i testy dotkniętych obszarów
  (`npm run test:*` – lista w [`skrypty-i-testy.md`](skrypty-i-testy.md)). Czerwone = nie pushujemy.
- Pliki, których nie zmieniałeś (np. nieśledzone notatki użytkownika), nie trafiają do commita.

### Zmiany w bazie (wspólna baza = produkcja)

- SQL uruchamia **użytkownik** w Supabase → SQL Editor – w tej chwili od razu na produkcji. Agent podaje gotowe polecenia
  i dopisuje je do `supabase/schema.sql` (idempotentnie, zasady w `AGENTS.md`).
- **Tylko zmiany wstecznie zgodne:** dodawanie tabel/kolumn z wartością domyślną, nowe polityki. Bez usuwania i zmiany nazw
  kolumn, których używa kod na produkcji.
- Kod ma działać **w obu kolejnościach**: nowy kod na starej bazie (SQL jeszcze nie uruchomiony) i stary kod
  na nowej bazie (SQL już uruchomiony, deploy jeszcze nie przeszedł). Przykład: `lib/progress.ts` czyta bez kolumny `item`,
  gdy jej brak.
- Usunięcie danych albo kolumny = osobna decyzja użytkownika, po wdrożeniu kodu, który z nich już nie korzysta.

### Cofanie

- Kod: Vercel → Deployments → poprzednie wdrożenie → **Instant Rollback** albo `git revert` + push do `main`.
- **Baza się nie cofa** razem z kodem – kolejny powód, żeby zmiany schematu były wstecznie zgodne.
