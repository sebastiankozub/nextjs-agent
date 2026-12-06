# Lekcja 9 – zrzuty do oddania

Odwołuje się do nich `../lekcja-09-oddanie.md`. ✅ = zrzut jest w folderze, ⬜ = do zrobienia ręcznie.

| Plik | Co widać | Do czego | Stan |
|---|---|---|---|
| `01-vercel-cron-lista.png` | Vercel → Observability → Schedules → Cron Jobs: `/api/cron/morning`, `0 5 * * *`, Active | cron ustawiony (4 pkt) | ⬜ |
| `02-vercel-cron-logi.png` | View Logs przy cronie: wywołanie ze statusem 200 | cron działa | ⬜ |
| `03a-briefings-localhost.png` | `/briefings` lokalnie: wpisy „ręcznie” i „webhook”, statusy ok / częściowy, czas polski | W2 standard, W3 | ✅ |
| `03b-briefings-vercel.png` | `/briefings` na Vercel (nextjs-agent-five.vercel.app): te same wpisy, czas polski | publikacja, W3 | ✅ |
| `03-briefings-cron-rano.png` | **praca domowa**: `/briefings` po 7:00 – wpis „cron” z datą i polską godziną | briefing sam (4 pkt) + **zrzut na czat kursu** | ⬜ |
| `04-briefing-tresc.png` | treść briefingu: pogoda, kursy, krypto, prasówka, trzy sekcje AI, źródła | W1 | ⬜ |
| `05-briefing-czesciowy.png` | status „częściowy” przy symulowanej awarii kursów (`BRIEFING_SYMULUJ_AWARIE=kursy`) | W1 standard | ⬜ |
| `06-webhook-powtorka.png` | terminal: `webhook:test:zlecenie-powtorka` – 2. raz „To powtórka” | W3, idempotencja | ⬜ |
| `07-webhook-parallel.png` | terminal: `webhook:test:parallel` – 1 przyjęte + 1 powtórka | W3 dla szybkich | ⬜ |
| `08-webhook-zlecenie-w-briefings.png` | `/briefings`: wpis „webhook” z reakcją na `nowe_zlecenie` | W3 dla szybkich | ⬜ |
| `09-supabase-event-id.png` | Table Editor → `briefings`: kolumna `event_id`, brak duplikatów | W3 | ⬜ |
