"use client";

import { useEffect, useState } from "react";

type Point = { step: number; mean: number; lower: number; upper: number };
type Status = "idle" | "loading" | "success" | "error";
type Explanation = {
  explanation: string;
  retrieved: { source: string; score: number }[];
  generator: string;
  injection_flagged: boolean;
};

// a demo series so the app is usable immediately (trend + weekly season)
const DEMO = Array.from({ length: 42 }, (_, i) =>
  +(50 + 0.3 * i + 6 * Math.sin((2 * Math.PI * i) / 7) + (Math.random() - 0.5) * 2).toFixed(2)
);

export default function Home() {
  const [seriesText, setSeriesText] = useState(DEMO.join(", "));
  const [horizon, setHorizon] = useState(7);
  const [status, setStatus] = useState<Status>("idle");
  const [forecast, setForecast] = useState<Point[]>([]);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<number[]>([]);
  const [question, setQuestion] = useState("Why does the interval get wider over the horizon?");
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [explaining, setExplaining] = useState(false);

  async function run() {
    const series = seriesText
      .split(/[\s,]+/)
      .map((s) => Number(s))
      .filter((n) => !Number.isNaN(n));

    if (series.length < 16) {
      setStatus("error");
      setError("Enter at least 16 numeric values (comma or space separated).");
      return;
    }

    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ series, horizon }),
      });
      const data = await res.json();
      if (!res.ok) {
        // surface the backend's validation message (422) or any error
        const detail =
          typeof data.detail === "string" ? data.detail : "Request failed.";
        throw new Error(detail);
      }
      setHistory(series);
      setForecast(data.forecast as Point[]);
      setExplanation(null);
      setStatus("success");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  async function explain() {
    const series = seriesText
      .split(/[\s,]+/)
      .map((s) => Number(s))
      .filter((n) => !Number.isNaN(n));
    setExplaining(true);
    setExplanation(null);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ series, horizon, question }),
      });
      const data = await res.json();
      if (res.ok) setExplanation(data as Explanation);
    } catch {
      /* explanation is optional; keep the forecast usable */
    } finally {
      setExplaining(false);
    }
  }

  return (
    <main className="wrap">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <p className="eyebrow" style={{ margin: 0 }}>Module 14 · Capstone reference</p>
        <DriftBadge />
      </div>
      <h1>End-to-End AI Forecast</h1>
      <p className="lede">
        Enter a series; the FastAPI model returns a probabilistic forecast with
        90% prediction intervals. This UI is a small state machine — idle →
        loading → success / error — exactly as taught in Module 12.
      </p>

      <div className="card">
        <label htmlFor="series">Historical series (oldest → newest)</label>
        <textarea
          id="series"
          value={seriesText}
          onChange={(e) => setSeriesText(e.target.value)}
          spellCheck={false}
        />
        <div className="row">
          <div>
            <label htmlFor="horizon">Forecast horizon (steps)</label>
            <input
              id="horizon"
              type="number"
              min={1}
              max={90}
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
            />
          </div>
          <button className="run" onClick={run} disabled={status === "loading"}>
            {status === "loading" ? "Forecasting…" : "▶ Forecast"}
          </button>
        </div>
        <p className="hint">
          {seriesText.split(/[\s,]+/).filter((s) => s.trim() !== "").length} values entered · needs ≥ 16
        </p>
      </div>

      {status === "loading" && (
        <div className="status loading">Calling the forecast service…</div>
      )}

      {status === "error" && (
        <div className="status error">
          <strong>Couldn&apos;t forecast.</strong> {error}{" "}
          <button
            className="run"
            style={{ marginLeft: 10, padding: "6px 14px" }}
            onClick={run}
          >
            Retry
          </button>
        </div>
      )}

      {status === "success" && forecast.length > 0 && (
        <>
          <div className="card">
            <label>Forecast</label>
            <Chart history={history} forecast={forecast} />
          </div>

          <div className="card">
            <label>Values &amp; 90% interval</label>
            <table>
              <thead>
                <tr>
                  <th>Step</th>
                  <th>Lower</th>
                  <th>Forecast</th>
                  <th>Upper</th>
                </tr>
              </thead>
              <tbody>
                {forecast.map((p) => (
                  <tr key={p.step}>
                    <td>+{p.step}</td>
                    <td>{p.lower.toFixed(2)}</td>
                    <td>
                      <strong>{p.mean.toFixed(2)}</strong>
                    </td>
                    <td>{p.upper.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <label htmlFor="q">Ask about this forecast (RAG-grounded)</label>
            <div className="row">
              <div>
                <input
                  id="q"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. How is the interval computed?"
                />
              </div>
              <button className="run" onClick={explain} disabled={explaining}>
                {explaining ? "Explaining…" : "Explain"}
              </button>
            </div>
            {explanation && (
              <div style={{ marginTop: 16 }}>
                <p style={{ margin: "0 0 10px" }}>{explanation.explanation}</p>
                <p className="hint">
                  Grounded in: {explanation.retrieved.map((r) => r.source).join(", ") || "—"} ·
                  generator: {explanation.generator}
                  {explanation.injection_flagged &&
                    " · ⚠ prompt-injection detected in question and ignored"}
                </p>
              </div>
            )}
            <p className="hint">
              Answers are retrieved from a methodology knowledge base and grounded in
              it — the model won&apos;t invent facts, and injection attempts in your
              question are flagged and ignored.
            </p>
          </div>

          <div className="banner">
            These are model estimates with uncertainty, not certainties. The
            interval widens with the horizon because forecast error compounds —
            communicate that to users rather than showing a single confident line.
          </div>
        </>
      )}

      <p className="footer">
        Frontend → <code>/api/predict</code> (server) → FastAPI model. Secrets
        stay server-side. Reference solution for the AI Engineering Intensive.
      </p>
    </main>
  );
}

/* ---- live drift status pill: polls /metrics/drift every 5s (Module 13) ---- */
function DriftBadge() {
  const [drift, setDrift] = useState<{ status: string; p_value?: number } | null>(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/drift", { cache: "no-store" });
        const data = await res.json();
        if (active) setDrift(data);
      } catch {
        /* ignore transient failures */
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const map: Record<string, { label: string; bg: string; fg: string }> = {
    ok: { label: "● inputs healthy", bg: "#0f2318", fg: "#4ade80" },
    drift_detected: { label: "▲ drift detected", bg: "#2a1315", fg: "#fca5a5" },
    insufficient_data: { label: "○ awaiting traffic", bg: "#1a2338", fg: "#9aa7bd" },
    unavailable: { label: "○ monitor offline", bg: "#1a2338", fg: "#9aa7bd" },
  };
  const s = (drift && map[drift.status]) || map.unavailable;

  return (
    <span
      title="Live input-drift status vs. the training distribution"
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, background: s.bg,
        color: s.fg, borderRadius: 999, padding: "5px 12px", fontSize: 12,
        fontWeight: 700, border: "1px solid #27324b",
      }}
    >
      {s.label}
      {drift?.status === "drift_detected" && drift.p_value !== undefined && (
        <span style={{ opacity: 0.8, fontWeight: 500 }}>p={drift.p_value.toExponential(1)}</span>
      )}
    </span>
  );
}

/* ---- inline SVG chart: history + forecast mean + interval band ---- */
function Chart({ history, forecast }: { history: number[]; forecast: Point[] }) {
  const W = 760;
  const H = 300;
  const pad = { l: 44, r: 16, t: 16, b: 28 };

  const hist = history.map((v, i) => ({ x: i, y: v }));
  const n = history.length;
  const fc = forecast.map((p) => ({ x: n - 1 + p.step, ...p }));

  const allY = [
    ...history,
    ...forecast.flatMap((p) => [p.lower, p.upper]),
  ];
  const yMin = Math.min(...allY);
  const yMax = Math.max(...allY);
  const xMax = n - 1 + forecast.length;

  const sx = (x: number) =>
    pad.l + (x / xMax) * (W - pad.l - pad.r);
  const sy = (y: number) =>
    H - pad.b - ((y - yMin) / (yMax - yMin || 1)) * (H - pad.t - pad.b);

  const histPath = hist.map((p, i) => `${i ? "L" : "M"}${sx(p.x)},${sy(p.y)}`).join(" ");
  const bridge = `M${sx(hist[n - 1].x)},${sy(hist[n - 1].y)} L${sx(fc[0].x)},${sy(fc[0].mean)}`;
  const meanPath = fc.map((p, i) => `${i ? "L" : "M"}${sx(p.x)},${sy(p.mean)}`).join(" ");
  const band =
    `M${sx(fc[0].x)},${sy(fc[0].upper)} ` +
    fc.map((p) => `L${sx(p.x)},${sy(p.upper)}`).join(" ") +
    " " +
    [...fc].reverse().map((p) => `L${sx(p.x)},${sy(p.lower)}`).join(" ") +
    " Z";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Forecast chart">
      {/* y gridlines */}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = pad.t + t * (H - pad.t - pad.b);
        const val = (yMax - t * (yMax - yMin)).toFixed(0);
        return (
          <g key={t}>
            <line x1={pad.l} y1={y} x2={W - pad.r} y2={y} stroke="#27324b" strokeWidth={1} />
            <text x={pad.l - 8} y={y + 4} fill="#9aa7bd" fontSize={11} textAnchor="end">
              {val}
            </text>
          </g>
        );
      })}
      {/* boundary between history and forecast */}
      <line x1={sx(n - 1)} y1={pad.t} x2={sx(n - 1)} y2={H - pad.b} stroke="#3b4763" strokeDasharray="4 4" />
      {/* interval band */}
      <path d={band} fill="rgba(96,165,250,0.18)" stroke="none" />
      {/* history */}
      <path d={histPath} fill="none" stroke="#9aa7bd" strokeWidth={2} />
      {/* forecast mean */}
      <path d={bridge} fill="none" stroke="#60a5fa" strokeWidth={2.4} strokeDasharray="5 4" />
      <path d={meanPath} fill="none" stroke="#60a5fa" strokeWidth={2.4} />
      {fc.map((p) => (
        <circle key={p.step} cx={sx(p.x)} cy={sy(p.mean)} r={3.2} fill="#60a5fa" />
      ))}
    </svg>
  );
}
