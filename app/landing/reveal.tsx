"use client";

import { useEffect } from "react";

// Wejście sekcji przy przewijaniu. Bez JavaScriptu i przy ograniczonych animacjach wszystko jest
// widoczne od razu: ukrywanie włącza się dopiero po dodaniu klasy .lp-motion do strony.
export default function Reveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    // To, co już jest na ekranie przy starcie, pokazujemy bez animacji (nic nie mignie).
    const vh = window.innerHeight;
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < vh * 0.9) el.classList.add("is-in");
    });
    root.classList.add("lp-motion");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    items.filter((el) => !el.classList.contains("is-in")).forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return null;
}
