// Dziennik postępów: liczenie tygodni. Bez bazy i modelu: npm run test:progress
import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidDate, summarize, warsawToday, weekStart } from "../lib/progress-stats.ts";
import { parseParam, trackParam } from "../lib/onboarding.ts";

const run = (id, date, value) => ({ id, date, hobby: "bieganie", metric: "dystans", value, unit: "km" });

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
  const guitar = { id: 4, date: "2026-11-01", hobby: "gitara", metric: "czas", value: 30, unit: "min" };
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
