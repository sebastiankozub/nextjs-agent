"use client";

import { useState } from "react";
import {
  MISSING_MARKER,
  TRIAGE_MAX_EMAILS,
  countPriorities,
  sortByPriority,
  TRIAGE_MAX_TOTAL_LENGTH,
  splitEmails,
  type TriageItem,
  type TriagePriority,
} from "../../lib/triage/triage-shared";

// Lekcja 8, W1: formularz triage. Wynik: karty w kolejności maili. Brak przycisku „Wyślij” – tylko „Kopiuj szkic”.

const PRIORITY_ICON: Record<TriagePriority, string> = { wysoki: "🔴", średni: "🟡", niski: "🟢" };

/** Szkic z wyróżnionymi znacznikami [DO UZUPEŁNIENIA: …] – żeby nie dało się ich przeoczyć przed wysłaniem. */
function DraftText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(MISSING_MARKER)) {
    parts.push(text.slice(last, m.index));
    parts.push(
      <mark key={m.index} className="triage-missing">
        {m[0]}
      </mark>,
    );
    last = (m.index ?? 0) + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

export default function TriageForm() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<TriageItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  const detected = splitEmails(text).length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setItems(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const msg = data?.message ?? `Serwer zwrócił błąd (${res.status}).`;
        setError(res.status === 401 ? `${msg} Tekst maili zostaje w polu – skopiuj go przed odświeżeniem.` : msg);
        return;
      }
      setItems(data.items as TriageItem[]);
    } catch {
      setError("Brak połączenia z serwerem. Sprawdź, czy działa npm run dev, i spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  async function copyDraft(index: number, draft: string) {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(index);
      setTimeout(() => setCopied((c) => (c === index ? null : c)), 2000);
    } catch {
      setError("Nie udało się skopiować – zaznacz szkic myszą i naciśnij Ctrl+C.");
    }
  }

  return (
    <>
      <form className="profile-form upload-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="upload-fields" disabled={busy}>
          <label className="profile-field">
            <span>
              Maile{" "}
              <span className="char-count">
                (wykryto: {detected} / {TRIAGE_MAX_EMAILS})
              </span>
            </span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={TRIAGE_MAX_TOTAL_LENGTH}
              rows={16}
              placeholder={"Od: …\nTemat: …\nTreść maila…\n---\nOd: …\nTemat: …\nTreść kolejnego maila…"}
            />
          </label>
        </fieldset>
        <div className="profile-actions">
          <button type="submit" disabled={busy || detected === 0 || detected > TRIAGE_MAX_EMAILS}>
            {busy ? "Agent sortuje…" : "Posortuj"}
          </button>
          {busy && <p className="hint" role="status">Agent sortuje… (do pół minuty)</p>}
          {detected > TRIAGE_MAX_EMAILS && <p className="msg-error">Najwyżej {TRIAGE_MAX_EMAILS} maili naraz.</p>}
        </div>
        {error && (
          <p className="msg-error" role="alert">
            ⚠️ {error}
          </p>
        )}
      </form>

      {items && (
        <section className="triage-results" aria-label="Wyniki triage">
          {(() => {
            const c = countPriorities(items);
            return (
              <p className="triage-summary" role="status">
                <strong>Podsumowanie:</strong> 🔴 wysoki: {c.wysoki} · 🟡 średni: {c.średni} · 🟢 niski: {c.niski}
                {c.bledy > 0 ? ` · ⚠️ błąd: ${c.bledy}` : ""}
                <span className="hint"> (karty od najpilniejszych)</span>
              </p>
            );
          })()}
          {sortByPriority(items).map((item, i) => (
            <article key={item.index} className={`travel-card triage-card${item.ok ? ` prio-${item.triage.priorytet}` : " missing"}`}>
              {item.ok ? (
                <>
                  <header>
                    <h3>
                      {i + 1}. {item.triage.nadawca}
                    </h3>
                    <span className="hint">mail nr {item.index + 1}</span>
                  </header>
                  <p className="triage-subject">{item.triage.temat}</p>
                  <div className="triage-tags">
                    <span className="card-status">{item.triage.kategoria}</span>
                    <span className="card-status">
                      {PRIORITY_ICON[item.triage.priorytet]} priorytet: {item.triage.priorytet}
                    </span>
                  </div>
                  <p className="card-detail triage-reason">{item.triage.uzasadnienie}</p>
                  <pre className="triage-draft">
                    <DraftText text={item.triage.szkic} />
                  </pre>
                  {item.triage.zrodla.map((title) => (
                    <p key={title} className="triage-source">
                      📎 Źródło: {title}
                    </p>
                  ))}
                  {item.warning && <p className="msg-error">⚠️ {item.warning}</p>}
                  <div className="profile-actions">
                    <button type="button" className="secondary" onClick={() => copyDraft(item.index, item.triage.szkic)}>
                      {copied === item.index ? "✓ Skopiowano" : "Kopiuj szkic"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <header>
                    <h3>{i + 1}. Mail nr {item.index + 1}</h3>
                    <span className="card-status missing">błąd</span>
                  </header>
                  <p className="card-missing">⚠️ {item.message}</p>
                  {item.details?.map((d) => (
                    <p key={d} className="card-detail">
                      {d}
                    </p>
                  ))}
                  <p className="hint">Kliknij „Posortuj” ponownie – pozostałe karty są w porządku.</p>
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
