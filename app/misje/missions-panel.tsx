"use client";

import { useState } from "react";
import { missionResultToText, type MissionResponse, type MissionResult, type PublicMission } from "../../lib/missions-shared";

// Lekcja 8, W2: wybór misji, formularz z pól definicji, wynik jako sekcje (ten sam widok dla każdej misji).

export default function MissionsPanel({ missions }: { missions: PublicMission[] }) {
  const [selectedId, setSelectedId] = useState(missions[0]?.id ?? "");
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; details?: string[] } | null>(null);
  const [result, setResult] = useState<MissionResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(missionResultToText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError({ message: "Nie udało się skopiować – zaznacz wynik myszą i naciśnij Ctrl+C." });
    }
  }

  const mission = missions.find((m) => m.id === selectedId) ?? null;
  const current = (mission && values[mission.id]) || {};
  const missingRequired = mission?.fields.some((f) => f.required && !(current[f.name] ?? "").trim()) ?? true;

  function setField(name: string, value: string) {
    if (!mission) return;
    setValues((v) => ({ ...v, [mission.id]: { ...(v[mission.id] ?? {}), [name]: value } }));
  }

  function choose(id: string) {
    if (busy) return;
    setSelectedId(id);
    setResult(null);
    setError(null);
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!mission || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ missionId: mission.id, input: current }),
      });
      const data = (await res.json().catch(() => null)) as MissionResponse | null;
      if (!data) {
        setError({ message: `Serwer zwrócił błąd (${res.status}). Spróbuj ponownie.` });
      } else if (!data.ok) {
        setError({ message: res.status === 401 ? `${data.message} Dane z formularza zostają – skopiuj je przed odświeżeniem.` : data.message, details: data.details });
      } else {
        setResult(data.result);
      }
    } catch {
      setError({ message: "Brak połączenia z serwerem. Sprawdź, czy działa npm run dev, i spróbuj ponownie." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="mission-list" aria-label="Lista misji">
        {missions.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mission-choice${m.id === selectedId ? " active" : ""}`}
            aria-pressed={m.id === selectedId}
            onClick={() => choose(m.id)}
            disabled={busy}
          >
            <strong>{m.name}</strong>
            <span>{m.description}</span>
          </button>
        ))}
      </section>

      {mission && (
        <form className="profile-form upload-form mission-form" onSubmit={run} noValidate>
          <fieldset className="upload-fields" disabled={busy}>
            {mission.fields.map((f) => (
              <label key={f.name} className="profile-field">
                <span>
                  {f.label}{" "}
                  <span className="char-count">
                    ({(current[f.name] ?? "").length} / {f.maxLength})
                  </span>
                </span>
                {f.type === "textarea" ? (
                  <textarea value={current[f.name] ?? ""} onChange={(e) => setField(f.name, e.target.value)} maxLength={f.maxLength} rows={10} placeholder={f.placeholder} />
                ) : (
                  <input value={current[f.name] ?? ""} onChange={(e) => setField(f.name, e.target.value)} maxLength={f.maxLength} placeholder={f.placeholder} />
                )}
              </label>
            ))}
          </fieldset>
          <div className="profile-actions">
            <button type="submit" disabled={busy || missingRequired}>
              {busy ? "Agent pracuje…" : "Uruchom misję"}
            </button>
            {busy && (
              <p className="hint" role="status">
                Agent pracuje… (to może potrwać do minuty)
              </p>
            )}
          </div>
          {error && (
            <div className="msg-error upload-error" role="alert">
              <p>⚠️ {error.message}</p>
              {error.details?.map((d) => (
                <p key={d}>{d}</p>
              ))}
            </div>
          )}
        </form>
      )}

      {result && (
        <article className="travel-card mission-result" aria-label="Wynik misji">
          <header>
            <h3>{result.title}</h3>
          </header>
          {result.sections.map((s) => (
            <section key={s.title} className="mission-section">
              <h4>{s.title}</h4>
              {s.table && (
                <div className="mission-table-wrap">
                  <table className="mission-table">
                    <thead>
                      <tr>
                        <th scope="col">{s.table.corner}</th>
                        {s.table.columns.map((c) => (
                          <th key={c} scope="col">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.rows.map((r) => (
                        <tr key={r.label}>
                          <th scope="row">{r.label}</th>
                          {r.cells.map((c, i) => (
                            <td
                              key={i}
                              className={c === "brak danych" ? "no-data" : undefined}
                              title={c !== "brak danych" && r.proofs?.[i] ? `Dowód z wyszukiwania: „${r.proofs[i]}”` : undefined}
                            >
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {s.lead && (
                <p className="mission-lead">
                  <strong>{s.lead}</strong>
                </p>
              )}
              {s.text && <p>{s.text}</p>}
              {s.bullets && (
                <ul>
                  {s.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {s.links &&
                (() => {
                  const items = s.links.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.title}
                      </a>
                    </li>
                  ));
                  // Ponumerowane źródła: numer na liście = [n] przy faktach.
                  return s.numbered ? <ol className="mission-links">{items}</ol> : <ul className="mission-links">{items}</ul>;
                })()}
              {s.note && <p className="card-missing">{s.note}</p>}
            </section>
          ))}
          <div className="profile-actions">
            <button type="button" className="secondary" onClick={copyResult}>
              {copied ? "✓ Skopiowano" : "Kopiuj jako tekst"}
            </button>
          </div>
          <p className="mission-done">
            🕒 Misja wykonana: {new Date(result.finishedAt).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "long", timeStyle: "medium" })}
          </p>
        </article>
      )}
    </>
  );
}
