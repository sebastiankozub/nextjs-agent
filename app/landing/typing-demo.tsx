"use client";

import { useEffect, useState } from "react";

// Główna animacja strony powitalnej: krótka rozmowa, która „pisze się” na oczach odwiedzającego.
// To zwykły tekst (bez modelu i bez bazy). Czytnik ekranu dostaje od razu całą rozmowę (sr-only),
// a wersja animowana jest ukryta przed nim (aria-hidden). Przy ograniczonych animacjach – od razu cały tekst.

type Props = { question: string; answer: string[] };

const QUESTION_MS = 28;
const ANSWER_MS = 14;
const PAUSE_MS = 700;

export default function TypingDemo({ question, answer }: Props) {
  const answerText = answer.join("\n");
  const total = question.length + answerText.length;
  const [shown, setShown] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      setShown(total);
      return;
    }
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      count += 1;
      setShown(count);
      if (count >= total) return;
      // Po pytaniu chwila „namysłu”, potem szybsza odpowiedź.
      const delay = count === question.length ? PAUSE_MS : count < question.length ? QUESTION_MS : ANSWER_MS;
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [question.length, total]);

  const typedQuestion = question.slice(0, shown);
  const typedAnswer = answerText.slice(0, Math.max(0, shown - question.length));
  const answering = shown >= question.length;
  const thinking = answering && typedAnswer.length === 0 && !reduced;
  const done = shown >= total;

  return (
    <figure className="lp-demo" aria-label="Przykład rozmowy z asystentem">
      <figcaption className="lp-demo-label">
        <span className="lp-dot" aria-hidden="true" /> Przykład
      </figcaption>

      <div className="sr-only">
        <p>Pytanie: {question}</p>
        <p>Odpowiedź asystenta: {answer.join(" ")}</p>
      </div>

      <div className="lp-demo-body" aria-hidden="true">
        {/* Pełny tekst w niewidocznej warstwie trzyma wysokość – nic nie skacze w trakcie pisania. */}
        <div className="lp-bubble lp-bubble-user">
          <span className="lp-ghost">{question}</span>
          <span className="lp-live">
            {typedQuestion}
            {!answering && <span className="lp-caret" />}
          </span>
        </div>
        <div className={`lp-bubble lp-bubble-agent${answering ? "" : " is-waiting"}`}>
          <span className="lp-ghost">{answerText}</span>
          <span className="lp-live">
            {thinking ? (
              <span className="lp-thinking">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <>
                {typedAnswer}
                {answering && !done && <span className="lp-caret" />}
              </>
            )}
          </span>
        </div>
      </div>
    </figure>
  );
}
