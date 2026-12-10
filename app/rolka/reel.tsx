"use client";

import { useEffect, useState } from "react";
import { PRODUCT_NAME } from "../../lib/product";
import "../landing/landing.css";
import "./rolka.css";
import BrandSteps from "../ui/brand-steps";

// Rolka 15 s: 0–3 s problem, 3–10 s trzy funkcje, 10–15 s nazwa, hasło i adres.
// Cały ruch to animacje CSS (rolka.css). Odtworzenie od nowa = nowy klucz, więc React buduje scenę od zera
// i animacje startują od 0 s. Przy ograniczonych animacjach od razu widać ostatnią planszę.

const FEATURES = [
  { title: "Postępy na wykresie", text: "Zapisuje Twoje wyniki w dzienniku." },
  { title: "Porada na dziś", text: "Jeden konkretny krok dopasowany do Twoich celów." },
  { title: "Trening na gorszy dzień", text: "Krótka rozmowa, która pomaga wrócić do celu." },
];

export default function Reel({ address }: { address: string | null }) {
  const [run, setRun] = useState(0);
  const replay = () => setRun((n) => n + 1);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "r" || event.key === "R") setRun((n) => n + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="lp reel-page">
      {/* Kliknięcie w kadr = od początku (przycisk pod kadrem robi to samo z klawiatury). */}
      <div className="reel-stage" onClick={replay}>
        <div key={run} className="reel-scenes">
          <div className="reel-bg" aria-hidden="true">
            <span className="lp-orb lp-orb-a" />
            <span className="lp-orb lp-orb-b" />
            <svg className="lp-rings" viewBox="0 0 600 600">
              <circle cx="300" cy="300" r="120" />
              <circle cx="300" cy="300" r="190" />
              <circle cx="300" cy="300" r="260" />
            </svg>
          </div>

          {/* 0–3 s: problem odbiorcy */}
          <section className="reel-scene reel-s1">
            <p className="reel-kicker">Dziś</p>
            <p className="reel-big">
              Chcesz rozwijać się szybciej, ale <em>nie zawsze masz energię.</em>
            </p>
          </section>

          {/* 3–10 s: trzy funkcje, jedna po drugiej */}
          <section className="reel-scene reel-s2">
            <p className="reel-kicker">{PRODUCT_NAME} potrafi</p>
            <ol className="reel-list">
              {FEATURES.map((f, i) => (
                <li key={f.title} className={`reel-item reel-item-${i + 1}`}>
                  <span className="reel-num">0{i + 1}</span>
                  <span className="reel-item-title">{f.title}</span>
                  <span className="reel-item-text">{f.text}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 10–15 s: nazwa, hasło, adres – zostaje na ekranie */}
          <section className="reel-scene reel-s3">
            <span className="reel-mark" aria-hidden="true">
              <BrandSteps />
            </span>
            <p className="reel-name">{PRODUCT_NAME}</p>
            <p className="reel-slogan">
              Każdy dzień o krok dalej. <em>I widać to na&nbsp;wykresie.</em>
            </p>
            {address && <p className="reel-address">{address}</p>}
          </section>

          <span className="reel-progress" aria-hidden="true" />
        </div>
      </div>
      <p className="reel-hint">
        <button type="button" className="reel-replay" onClick={replay}>
          ↻ Od początku
        </button>
        albo klawisz R
      </p>
    </main>
  );
}
