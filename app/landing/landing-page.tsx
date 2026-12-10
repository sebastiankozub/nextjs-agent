import Link from "next/link";
import { EXAMPLE_QUESTION, PRODUCT_NAME } from "../../lib/product";
import ThemePicker from "../theme-picker";
import Reveal from "./reveal";
import TypingDemo from "./typing-demo";
import "./landing.css";

// Strona powitalna (lekcja 11, W1) – widzi ją niezalogowana osoba pod adresem /.
// Bez modelu i bez bazy: same stałe teksty. Każde zdanie o możliwościach odpowiada temu, co jest w kodzie
// (dziennik postępów – lib/tools/postepy.ts i /postepy, baza wiedzy ze źródłem – lib/knowledge.ts,
// misja „Rozmowa o pracę” – lib/mission-interview.ts, limity – lib/security/rate-limit.ts).

const SIGNUP = "/login?tryb=rejestracja";
const LOGIN = "/login";

const DEMO_ANSWER = [
  "Na początek śledź trzy rzeczy: dystans, czas i samopoczucie po biegu.",
  "W tym tygodniu: trzy spokojne wyjścia po 20 minut, marsz na zmianę z truchtem.",
  "Po każdym biegu napisz mi wynik – zapiszę go w dzienniku, a postęp zobaczysz na wykresie.",
];

const FAQ = [
  {
    q: "Co dzieje się z moimi danymi?",
    a: "Rozmowy, profil, notatki i postępy widzisz tylko Ty – baza pozwala każdemu odczytać wyłącznie własne wpisy. Rozmowę usuniesz w historii, a to, co asystent o Tobie pamięta, poprawisz w profilu.",
  },
  {
    q: "Czy są jakieś limity?",
    a: "Tak, na liczbę pytań w ciągu godziny i na dzienną pracę asystenta. Gdy dojdziesz do limitu, asystent powie, kiedy możesz wrócić.",
  },
  {
    q: "Czy muszę coś instalować?",
    a: "Nie. Asystent działa w przeglądarce, na komputerze i na telefonie. Wystarczy adres e-mail albo konto Google.",
  },
  {
    q: "Skąd asystent bierze odpowiedzi o agencji?",
    a: "Tylko z dokumentów, które agencja dodała do bazy wiedzy. Nie dopowiada niczego z internetu – jeśli czegoś tam nie ma, mówi to wprost.",
  },
];

export default function LandingPage() {
  return (
    <div className="lp">
      <Reveal />
      <a className="lp-skip" href="#tresc">
        Przejdź do treści
      </a>

      <header className="lp-nav">
        <Link href="/" className="lp-logo" aria-label={`${PRODUCT_NAME} – strona główna`}>
          <span className="lp-logo-mark" aria-hidden="true">
            ✦
          </span>
          {PRODUCT_NAME}
        </Link>
        <div className="lp-nav-actions">
          <ThemePicker />
          <Link href={LOGIN} className="lp-nav-login">
            Zaloguj się
          </Link>
        </div>
      </header>

      <main id="tresc">
        {/* 1. Góra strony */}
        <section className="lp-hero" aria-labelledby="lp-title">
          <div className="lp-hero-bg" aria-hidden="true">
            <span className="lp-orb lp-orb-a" />
            <span className="lp-orb lp-orb-b" />
            <span className="lp-orb lp-orb-c" />
            <svg className="lp-rings" viewBox="0 0 600 600">
              <circle cx="300" cy="300" r="120" />
              <circle cx="300" cy="300" r="190" />
              <circle cx="300" cy="300" r="260" />
            </svg>
          </div>

          <div className="lp-hero-copy">
            <p className="lp-eyebrow">Asystent rozwoju osobistego</p>
            <h1 id="lp-title" className="lp-title">
              Wiesz, od czego zacząć.
              <span className="lp-title-accent"> Widzisz, ile już za&nbsp;Tobą.</span>
            </h1>
            <p className="lp-lead">
              {PRODUCT_NAME} zna Twoje cele, zapisuje postępy i odpowiada z materiałów agencji – zawsze ze źródłem.
            </p>
            <div className="lp-cta-row">
              <Link href={SIGNUP} className="lp-btn lp-btn-primary">
                Zacznij za darmo <span aria-hidden="true">→</span>
              </Link>
              <Link href={LOGIN} className="lp-btn lp-btn-ghost">
                Mam już konto
              </Link>
            </div>
          </div>

          <div className="lp-hero-demo">
            <TypingDemo question={EXAMPLE_QUESTION} answer={DEMO_ANSWER} />
          </div>
        </section>

        {/* 2. Problem i rezultat */}
        <section className="lp-section lp-contrast" aria-labelledby="lp-problem">
          <h2 id="lp-problem" className="sr-only">
            Problem i rezultat
          </h2>
          <div className="lp-contrast-card lp-before" data-reveal="left">
            <p className="lp-kicker">Dziś</p>
            <p className="lp-contrast-text">
              Chcesz się rozwijać, ale nie wiesz, od czego zacząć. Wyniki giną w notatkach, a materiały z agencji leżą
              w różnych plikach.
            </p>
          </div>
          <div className="lp-contrast-arrow" aria-hidden="true">
            <svg viewBox="0 0 64 24">
              <path d="M2 12h56M48 3l10 9-10 9" />
            </svg>
          </div>
          <div className="lp-contrast-card lp-after" data-reveal="right">
            <p className="lp-kicker">Z asystentem</p>
            <p className="lp-contrast-text">
              Asystent pamięta Twoje cele, podpowiada jeden konkretny krok i zapisuje każdy wynik. Pytasz o materiały
              agencji – dostajesz odpowiedź i nazwę dokumentu.
            </p>
          </div>
        </section>

        {/* 3. Trzy rzeczy, które agent potrafi – każda w innym układzie */}
        <section className="lp-section" aria-labelledby="lp-features">
          <div className="lp-head" data-reveal="up">
            <p className="lp-eyebrow">Co potrafi</p>
            <h2 id="lp-features" className="lp-h2">
              Trzy rzeczy, które robi najlepiej
            </h2>
          </div>

          <div className="lp-bento">
            <article className="lp-feature lp-feature-wide" data-reveal="up">
              <div>
                <span className="lp-num">01</span>
                <h3>Postępy na wykresie</h3>
                <p>
                  Poznaje Twoje hobby, proponuje, co warto w nim śledzić, i zapisuje wyniki w dzienniku. Na stronie
                  postępów widzisz je na wykresie.
                </p>
              </div>
              <svg className="lp-chart" viewBox="0 0 240 120" aria-hidden="true">
                <path className="lp-chart-grid" d="M0 30h240M0 60h240M0 90h240" />
                <path className="lp-chart-area" d="M0 104 L40 96 L80 88 L120 74 L160 66 L200 44 L240 30 L240 120 L0 120 Z" />
                <path className="lp-chart-line" d="M0 104 L40 96 L80 88 L120 74 L160 66 L200 44 L240 30" />
                <circle className="lp-chart-dot" cx="240" cy="30" r="5" />
              </svg>
            </article>

            <article className="lp-feature lp-feature-source" data-reveal="right">
              <span className="lp-num">02</span>
              <h3>Odpowiedzi ze źródłem</h3>
              <p>
                Odpowiada z dokumentów agencji i Twoich własnych. Gdy czegoś w nich nie ma, mówi to wprost.
              </p>
              <p className="lp-source-chip" aria-hidden="true">
                📎 Źródło: dokument agencji
              </p>
            </article>

            <article className="lp-feature lp-feature-prep" data-reveal="left">
              <span className="lp-num">03</span>
              <h3>Przygotowanie do ważnych chwil</h3>
              <p>
                Wklejasz ogłoszenie o pracę, a asystent pokazuje, jak się przygotować i co przypomnieć sobie przed
                rozmową.
              </p>
              <ul className="lp-prep-list">
                <li>Dopasowanie do ogłoszenia</li>
                <li>Plan przygotowania</li>
                <li>Co sobie przypomnieć</li>
              </ul>
            </article>
          </div>
        </section>

        {/* 4. Jak to działa – oś z trzema krokami */}
        <section className="lp-section lp-steps-wrap" aria-labelledby="lp-steps">
          <div className="lp-head" data-reveal="up">
            <p className="lp-eyebrow">Jak to działa</p>
            <h2 id="lp-steps" className="lp-h2">
              Trzy kroki do pierwszej odpowiedzi
            </h2>
          </div>
          <ol className="lp-steps">
            <li data-reveal="up">
              <span className="lp-step-num" aria-hidden="true">
                1
              </span>
              <h3>Załóż konto</h3>
              <p>Adres e-mail i hasło albo konto Google.</p>
            </li>
            <li data-reveal="up" style={{ transitionDelay: "120ms" }}>
              <span className="lp-step-num" aria-hidden="true">
                2
              </span>
              <h3>Kliknij przykład</h3>
              <p>W czacie czeka gotowe pytanie – zobaczysz, jak asystent odpowiada.</p>
            </li>
            <li data-reveal="up" style={{ transitionDelay: "240ms" }}>
              <span className="lp-step-num" aria-hidden="true">
                3
              </span>
              <h3>Zadaj własne pytanie</h3>
              <p>O swój cel, hobby albo materiały z agencji.</p>
            </li>
          </ol>
        </section>

        {/* 5. Dla kogo */}
        <section className="lp-section lp-who" aria-labelledby="lp-who">
          <div className="lp-who-head" data-reveal="left">
            <p className="lp-eyebrow">Dla kogo</p>
            <h2 id="lp-who" className="lp-h2">
              Dla klientów agencji, którzy chcą widzieć efekty
            </h2>
          </div>
          <ul className="lp-who-list">
            <li data-reveal="right">Wracasz do biegania po przerwie i chcesz widzieć, że idzie do przodu.</li>
            <li data-reveal="right" style={{ transitionDelay: "100ms" }}>
              Po warsztatach w agencji chcesz szybko znaleźć, co było w materiałach.
            </li>
            <li data-reveal="right" style={{ transitionDelay: "200ms" }}>
              Za tydzień masz rozmowę o pracę i chcesz spokojnie się do niej przygotować.
            </li>
          </ul>
        </section>

        {/* 6. Pytania i odpowiedzi */}
        <section className="lp-section lp-faq" aria-labelledby="lp-faq">
          <div className="lp-head" data-reveal="up">
            <p className="lp-eyebrow">Pytania</p>
            <h2 id="lp-faq" className="lp-h2">
              Zanim zaczniesz
            </h2>
          </div>
          <div className="lp-faq-list" data-reveal="fade">
            {FAQ.map((item) => (
              <details key={item.q} className="lp-faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 7. Dół strony */}
        <section className="lp-final" aria-labelledby="lp-final" data-reveal="zoom">
          <h2 id="lp-final" className="lp-final-title">
            Zacznij od jednego pytania.
          </h2>
          <p>Resztę asystent zapamięta.</p>
          <Link href={SIGNUP} className="lp-btn lp-btn-light">
            Zacznij za darmo <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>

      <footer className="lp-footer">
        <span className="lp-logo">
          <span className="lp-logo-mark" aria-hidden="true">
            ✦
          </span>
          {PRODUCT_NAME}
        </span>
        <span>Asystent rozwoju osobistego dla klientów agencji</span>
        <Link href={LOGIN}>Zaloguj się</Link>
      </footer>
    </div>
  );
}
