// Testy czystej logiki webhooka, prasówki i czasu polskiego – bez modelu, bazy i sieci.
// Uruchom: npm run test:webhook
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  webhookEventSchema,
  sprawdzTypZdarzenia,
  opisBledowKsztaltu,
  zlecenieSchema,
  WEBHOOK_MAX_DATA,
} from "../lib/briefing/webhook-schema.ts";
import { parsujRss, najnowsze, adresKanalu } from "../lib/tools/prasowka-rss.ts";
import { dzienPolski, czasPolski } from "../lib/czas-polski.ts";

const zdarzenie = (over = {}) => ({ event_id: "evt-1", type: "test", data: { a: 1 }, ...over });

test("zdarzenie: poprawny kształt przechodzi", () => {
  assert.equal(webhookEventSchema.safeParse(zdarzenie()).success, true);
});

test("zdarzenie: brak event_id, pusty type i data nie-obiekt są odrzucane", () => {
  assert.equal(webhookEventSchema.safeParse({ type: "x", data: {} }).success, false);
  assert.equal(webhookEventSchema.safeParse(zdarzenie({ type: "" })).success, false);
  assert.equal(webhookEventSchema.safeParse(zdarzenie({ data: "tekst" })).success, false);
  assert.equal(webhookEventSchema.safeParse(zdarzenie({ data: [1, 2] })).success, false);
});

test("zdarzenie: za duże pole data jest odrzucane", () => {
  const duze = { tekst: "x".repeat(WEBHOOK_MAX_DATA + 1) };
  assert.equal(webhookEventSchema.safeParse(zdarzenie({ data: duze })).success, false);
});

test("opis błędów: po polsku, bez echa treści", () => {
  const wynik = webhookEventSchema.safeParse({ type: "x", data: "SEKRETNA TRESC" });
  assert.equal(wynik.success, false);
  const opis = opisBledowKsztaltu(wynik.error);
  assert.match(opis, /Zły kształt zdarzenia/);
  assert.match(opis, /event_id/);
  assert.doesNotMatch(opis, /SEKRETNA TRESC/);
});

test("nowe_zlecenie: poprawne dane przechodzą, nieznane pola są usuwane", () => {
  const e = zdarzenie({
    type: "nowe_zlecenie",
    data: { klient: "Firma X", zakres: "Strona internetowa", budzet_pln: 5000, termin: "do końca miesiąca", obce: "x" },
  });
  const wynik = sprawdzTypZdarzenia(e);
  assert.equal(wynik.ok, true);
  assert.equal("obce" in wynik.event.data, false);
  assert.equal(wynik.event.data.klient, "Firma X");
});

test("nowe_zlecenie: opcjonalne pola można pominąć", () => {
  const wynik = sprawdzTypZdarzenia(zdarzenie({ type: "nowe_zlecenie", data: { klient: "A", zakres: "Aplikacja mobilna" } }));
  assert.equal(wynik.ok, true);
});

test("nowe_zlecenie: złe dane dają komunikat 400 z nazwami pól", () => {
  const wynik = sprawdzTypZdarzenia(zdarzenie({ type: "nowe_zlecenie", data: { klient: "", zakres: "ab", budzet_pln: -5 } }));
  assert.equal(wynik.ok, false);
  assert.match(wynik.message, /data\.klient/);
  assert.match(wynik.message, /data\.zakres/);
  assert.match(wynik.message, /data\.budzet_pln/);
});

test("nowe_zlecenie: budżet jako tekst jest odrzucany", () => {
  assert.equal(zlecenieSchema.safeParse({ klient: "A", zakres: "Strona www", budzet_pln: "dużo" }).success, false);
});

test("inny typ zdarzenia nie jest dodatkowo sprawdzany", () => {
  const e = zdarzenie({ type: "cokolwiek", data: { dowolne: true } });
  const wynik = sprawdzTypZdarzenia(e);
  assert.equal(wynik.ok, true);
  assert.deepEqual(wynik.event, e);
});

const RSS = `<rss><channel>
<item><title><![CDATA[AI w firmach &amp; biurach - Serwis A]]></title><link>https://example.com/a</link><pubDate>Mon, 01 Jun 2026 08:00:00 GMT</pubDate><source url="https://a.pl">Serwis A</source></item>
<item><title>Nowszy wpis - Serwis B</title><link>https://example.com/b</link><pubDate>Tue, 02 Jun 2026 08:00:00 GMT</pubDate><source>Serwis B</source></item>
<item><title>Zły link</title><link>javascript:alert(1)</link><pubDate>Tue, 02 Jun 2026 09:00:00 GMT</pubDate></item>
<item><title></title><link>https://example.com/c</link></item>
<item><title>Bez daty</title><link>https://example.com/d</link></item>
</channel></rss>`;

test("RSS: parsuje tytuły, serwisy, daty i linki", () => {
  const w = parsujRss(RSS);
  assert.equal(w.length, 3);
  assert.equal(w[0].tytul, "AI w firmach & biurach");
  assert.equal(w[0].serwis, "Serwis A");
  assert.equal(w[0].data, "2026-06-01T08:00:00.000Z");
  assert.equal(w[1].tytul, "Nowszy wpis");
});

test("RSS: pomija wpisy bez tytułu i z niebezpiecznym linkiem, brak daty daje pusty tekst", () => {
  const w = parsujRss(RSS);
  assert.ok(!w.some((x) => x.link.startsWith("javascript:")));
  assert.ok(!w.some((x) => x.link.endsWith("/c")));
  assert.equal(w.find((x) => x.link.endsWith("/d")).data, "");
});

test("RSS: najnowsze sortuje malejąco i ucina do limitu", () => {
  const w = najnowsze(parsujRss(RSS), 2);
  assert.equal(w.length, 2);
  assert.equal(w[0].tytul, "Nowszy wpis");
  assert.equal(w[1].tytul, "AI w firmach & biurach");
});

test("RSS: adres kanału koduje temat", () => {
  const url = adresKanalu("sztuczna inteligencja");
  assert.match(url, /^https:\/\/news\.google\.com\/rss\/search\?q=/);
  assert.match(url, /sztuczna%20inteligencja/);
});

test("czas polski: dzień liczony w Europe/Warsaw, nie w UTC", () => {
  // 22:30 UTC 30 czerwca = 00:30 w Polsce, już 1 lipca (CEST, UTC+2)
  assert.equal(dzienPolski("2026-06-30T22:30:00Z"), "2026-07-01");
  // zimą (CET, UTC+1): 23:30 UTC = 00:30 następnego dnia
  assert.equal(dzienPolski("2026-12-05T23:30:00Z"), "2026-12-06");
  assert.equal(dzienPolski("2026-12-05T12:00:00Z"), "2026-12-05");
});

test("czas polski: opis zawiera dopisek strefy", () => {
  assert.match(czasPolski("2026-06-01T05:00:00Z"), /\(czas polski\)$/);
});
