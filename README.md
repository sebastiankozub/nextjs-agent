# StepByStep – asystent rozwoju osobistego (kurs LABA „Agenci AI”)

„Każdy dzień o krok dalej. I widać to na wykresie.” Czat z narzędziami, dziennik postępów z wykresem, profil, notatki,
osobista i firmowa baza wiedzy (RAG), misje, poranne podsumowania (cron), webhook i panel administratora.

**Stos:** Next.js 16 · AI SDK 7 · OpenRouter · Supabase (Postgres, pgvector, Auth) · Vercel.
**Produkcja:** https://nextjs-agent-five.vercel.app/

## Szybki start

```powershell
npm.cmd ci
```

```powershell
Copy-Item .env.example .env.local
```

```powershell
npm.cmd run dev
```

Uzupełnij `.env.local`, przygotuj bazę w Supabase ([instalacja](docs/uzytkownik/instalacja.md)) i otwórz http://localhost:3000.

## Dokumentacja

| Dla kogo | Gdzie |
|---|---|
| Użytkownik: instalacja, korzystanie, administrator, aktualizacja, problemy | [docs/uzytkownik/](docs/uzytkownik/README.md) |
| Programista / agent AI: architektura, mapa kodu, narzędzia | [docs/techniczne/architektura.md](docs/techniczne/architektura.md) |
| Zasady bezpieczeństwa | [docs/techniczne/bezpieczenstwo.md](docs/techniczne/bezpieczenstwo.md) |
| Polecenia npm, testy, skrypty | [docs/techniczne/skrypty-i-testy.md](docs/techniczne/skrypty-i-testy.md) |
| Zasady pracy dla agentów AI | [AGENTS.md](AGENTS.md) |
| Opisy oddanych lekcji (archiwum) | [docs/README.md](docs/README.md#archiwum-lekcji-prace-oddane--nie-zmieniamy) |

## Najczęstsze polecenia

| Polecenie | Co robi |
|---|---|
| `npm.cmd run dev` | serwer lokalny |
| `npm.cmd run build` | build – po każdej zmianie |
| `npm.cmd run test:security` | testy bezpieczeństwa (są też `test:analysis`, `test:progress`, `test:webhook`) |
