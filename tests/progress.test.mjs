// Dziennik postępów: liczenie tygodni. Bez bazy i modelu: npm run test:progress
import assert from "node:assert/strict";
import { test } from "node:test";
import { bucketPoints, buildCards, isValidDate, summarize, warsawToday, weekStart } from "../lib/progress-stats.ts";
import { onboardingState, parseItemList, parseParam, trackParam } from "../lib/onboarding.ts";

const run = (id, date, value) => ({ id, date, hobby: "bieganie", metric: "dystans", value, unit: "km", item: "" });
const piano = (id, date, value, item) => ({ id, date, hobby: "pianino", metric: "czas ćwiczeń", value, unit: "min", item });

test("tydzień zaczyna się w poniedziałek", () => {
  assert.equal(weekStart("2026-12-07"), "2026-12-07"); // poniedziałek
  assert.equal(weekStart("2026-12-10"), "2026-12-07"); // czwartek
  assert.equal(weekStart("2026-12-13"), "2026-12-07"); // niedziela
});

test("porównuje ten i poprzedni tydzień", () => {
  const [s] = summarize([run(1, "2026-12-02", 8), run(2, "2026-12-08", 7), run(3, "2026-12-10", 5)], "2026-12-10");
  assert.deepEqual(s.tenTydzien, { liczbaWpisow: 2, suma: 12, srednia: 6 });
  assert.deepEqual(s.poprzedniTydzien, { liczbaWpisow: 1, suma: 8, srednia: 8 });
  assert.deepEqual(s.ostatniWynik, { data: "2026-12-10", wartosc: 5 });
});

test("różne parametry liczy osobno, a pusty tydzień ma zero", () => {
  const guitar = { id: 4, date: "2026-11-01", hobby: "gitara", metric: "czas", value: 30, unit: "min", item: "" };
  const result = summarize([run(1, "2026-12-10", 5), guitar], "2026-12-10");
  assert.equal(result.length, 2);
  const g = result.find((r) => r.hobby === "gitara");
  assert.deepEqual(g.tenTydzien, { liczbaWpisow: 0, suma: 0, srednia: null });
});

test("sprawdza daty", () => {
  assert.equal(isValidDate("2026-12-10"), true);
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("wczoraj"), false);
});

test("dzisiejsza data jest liczona w czasie polskim", () => {
  assert.equal(warsawToday(new Date("2026-12-10T23:30:00Z")), "2026-12-11");
});

test("wynik dopisuje hobby i parametr do profilu", () => {
  const entry = { hobby: "bieganie", metric: "dystans", unit: "km" };
  assert.deepEqual(trackParam({ hobby: "gitara" }, entry), {
    hobby: "gitara, bieganie",
    "bieganie – dystans (km)": "",
  });
});

test("istniejący parametr: stara liczba znika, a drugi raz nic się nie zmienia", () => {
  const entry = { hobby: "bieganie", metric: "dystans", unit: "km" };
  const cleared = trackParam({ hobby: "bieganie", "bieganie – dystans (km)": "18 km" }, entry);
  assert.deepEqual(cleared, { hobby: "bieganie", "bieganie – dystans (km)": "" });
  assert.equal(trackParam(cleared, entry), null);
});

test("zwykła pozycja profilu to nie parametr", () => {
  assert.equal(parseParam("e-mail", { hobby: "bieganie" }), null);
  assert.deepEqual(parseParam("bieganie – tempo (min/km)", { hobby: "bieganie" }), { hobby: "bieganie", metric: "tempo" });
});

test("elementy hobby: osobna seria dla każdego utworu i suma całego parametru", () => {
  const entries = [
    piano(1, "2026-12-14", 30, "sonata księżycowa"),
    piano(2, "2026-12-14", 40, "etiuda bertiniego"),
    piano(3, "2026-12-15", 20, "sonata księżycowa"),
    piano(4, "2026-12-15", 10, ""),
  ];
  const [card] = buildCards(entries, "2026-12-15");
  assert.deepEqual(
    card.series.map((s) => [s.element, s.entries.length, s.summary.tenTydzien.suma]),
    [
      ["etiuda bertiniego", 1, 40],
      ["sonata księżycowa", 2, 50],
      ["", 1, 10],
    ],
  );
  assert.deepEqual(card.razem.tenTydzien, { liczbaWpisow: 4, suma: 100, srednia: 25 });
  assert.equal(card.razem.lacznie.suma, 100);
  assert.equal(summarize(entries, "2026-12-15").length, 3);
});

test("wynik z elementem dopisuje element do listy w profilu", () => {
  const entry = { hobby: "pianino", metric: "czas ćwiczeń", unit: "min", item: "sonata księżycowa", itemsLabel: "utwory" };
  const first = trackParam({ hobby: "pianino" }, entry);
  assert.deepEqual(first, {
    hobby: "pianino",
    "pianino – czas ćwiczeń (min)": "",
    "pianino – lista (utwory)": "sonata księżycowa",
  });
  const second = trackParam(first, { ...entry, item: "etiuda bertiniego", itemsLabel: undefined });
  assert.equal(second["pianino – lista (utwory)"], "sonata księżycowa, etiuda bertiniego");
  assert.equal(trackParam(second, entry), null);
});

test("lista elementów to nie parametr do śledzenia", () => {
  const prefs = { hobby: "pianino", "pianino – lista (utwory)": "sonata" };
  assert.equal(parseParam("pianino – lista (utwory)", prefs), null);
  assert.deepEqual(parseItemList("pianino – lista (utwory)", prefs), { hobby: "pianino", label: "utwory" });
  assert.deepEqual(onboardingState({ preferences: prefs }).missing, ["pianino"]);
});

test("wykres sumuje wpisy w dniach, tygodniach i miesiącach", () => {
  const points = [
    { date: "2026-11-30", value: 10 }, // poniedziałek
    { date: "2026-12-01", value: 20 },
    { date: "2026-12-01", value: 5 },
    { date: "2026-12-08", value: 40 },
  ];
  assert.deepEqual(bucketPoints(points, "dzien"), [
    { date: "2026-11-30", value: 10, count: 1 },
    { date: "2026-12-01", value: 25, count: 2 },
    { date: "2026-12-08", value: 40, count: 1 },
  ]);
  assert.deepEqual(bucketPoints(points, "tydzien"), [
    { date: "2026-11-30", value: 35, count: 3 },
    { date: "2026-12-07", value: 40, count: 1 },
  ]);
  assert.deepEqual(bucketPoints(points, "miesiac"), [
    { date: "2026-11-01", value: 10, count: 1 },
    { date: "2026-12-01", value: 65, count: 3 },
  ]);
});

test("w okresie można wziąć maksimum albo średnią zamiast sumy (np. ciężar)", () => {
  const lifts = [
    { date: "2026-12-14", value: 80 },
    { date: "2026-12-14", value: 100 },
    { date: "2026-12-16", value: 90 },
  ];
  assert.deepEqual(bucketPoints(lifts, "tydzien", "max"), [{ date: "2026-12-14", value: 100, count: 3 }]);
  assert.deepEqual(bucketPoints(lifts, "tydzien", "srednia"), [{ date: "2026-12-14", value: 90, count: 3 }]);
  assert.deepEqual(bucketPoints(lifts, "miesiac"), [{ date: "2026-12-01", value: 270, count: 3 }]);
  assert.deepEqual(bucketPoints([{ date: "2026-12-14", value: 1 }, { date: "2026-12-14", value: 2 }], "tydzien", "srednia"), [
    { date: "2026-12-14", value: 1.5, count: 2 },
  ]);
});
