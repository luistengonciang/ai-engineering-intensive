# Capstone Report — End-to-End AI Forecasting System

*A worked example written to the Module 14 assignment rubric. It documents the reference implementation in this repository. Treat it as a template for your own capstone: keep the structure, replace the data, numbers, and judgments with your own.*

---

## 1. Problem & motivation

Many operational decisions — staffing, inventory, capacity, budgeting — depend on a short-horizon forecast of a single metric that a team watches daily. The recurring failure I wanted to address is not *accuracy in the abstract* but **decision-readiness**: a forecast that ships as a single number, with no uncertainty, no baseline comparison, and no way to tell when it has quietly stopped working. A point estimate invites false confidence; a system with no monitoring degrades silently as the world shifts.

The goal of this capstone was therefore to build the smallest *complete* system that a non-technical stakeholder could actually use: enter a recent history, receive a forecast **with a calibrated uncertainty band**, get a plain-language explanation of what the model did, and have the operators be alerted when incoming data drifts away from what the model was trained on. Success was defined up front as: (a) a deployed service a user can hit from a browser, (b) probabilistic forecasts that **beat a naive baseline** on a time-ordered holdout, and (c) live drift monitoring — not a notebook.

## 2. Data & limitations

The reference build uses a **synthetic daily series** (`train.py::demo_series`): a stable base level of 50 with strong weekly seasonality (amplitude 6), a mild monthly component (amplitude 2.5), and Gaussian noise (σ = 1.2), over 400 days. Synthetic data is a deliberate, disclosed choice — it makes the repository runnable by anyone with no data dependencies, and lets me construct clean drift scenarios for the monitoring demo.

The limitations of this are real and worth stating plainly:

- **No exogenous drivers.** Real demand responds to price, promotions, weather, and holidays. This series has none, so the model cannot learn effects it will face in production.
- **Stationary by construction.** The level is stable, which flatters both the model and the drift monitor. Real series trend and structurally break; forecasting *levels* of a trended series makes drift-on-raw-values noisy (a subtlety I hit during development and resolved by using a stationary reference — see §6).
- **Single series.** A production system usually forecasts many related series and benefits from a global model that shares strength across them.

To use the system on real data, `python train.py --csv your_series.csv` trains on a single-column CSV. The evaluation protocol below transfers unchanged; the numbers will not.

## 3. Model comparison & evaluation

Forecasting was framed as supervised regression (Module 8). Features are **leakage-safe by construction** (`model.py::make_row`): lags at 1, 2, 3, 7, and 14 steps plus a trailing 7-step rolling mean and standard deviation — every feature reads only data available strictly before the point being predicted. Multi-step forecasts are produced **recursively**, and 90% prediction intervals are `mean ± 1.64 · σ · √step`, where σ is the residual standard deviation on the training fit; the `√step` term widens the band over the horizon to reflect compounding recursive error.

Evaluation respects time — an **85/15 split by index**, never shuffled — and every model is measured against a **last-value naive baseline**, the honesty check from Modules 1 and 7.

| Model | Holdout MAE | Beats naive? |
|-------|------------:|:-------------|
| Naive (last value) | 4.12 | — (baseline) |
| **Gradient-boosted trees (shipped)** | **1.30** | **Yes (3.2× lower error)** |

The gradient-boosted model (scikit-learn `GradientBoostingRegressor`) reduces holdout MAE by roughly 68% relative to the naive baseline, driven mainly by the lag-7 feature capturing the dominant weekly cycle that a last-value forecast cannot. This is a meaningful, defensible margin on this data.

**Interpreting the interval.** Because the process is stationary, residuals are near-symmetric and the Gaussian interval is a reasonable approximation. On real (heteroscedastic, skewed) data I would validate calibration directly — checking that ~90% of realized values actually land inside the 90% band — and switch to quantile regression or conformal prediction if coverage were off. I flag this rather than assume it.

## 4. Architecture & key decisions

The system is a thin vertical slice through every layer of the course, with loose coupling so any layer can be replaced independently.

```
Browser (Next.js UI)  ──►  /api/* (Next server routes)  ──►  FastAPI backend  ──►  Forecaster
   state machine,            secret/URL boundary            typed + validated       + RAG explainer
   SVG chart, drift pill                                    /health /predict         + drift monitor
                                                            /explain /metrics/drift
```

Key decisions and their justifications:

- **Probabilistic, not point (Modules 8, 12).** The API returns `lower/mean/upper` per step and the UI charts the band, because the decision-relevant quantity is the range, not the point.
- **Validate at the boundary (Module 10).** Pydantic rejects malformed input (series < 16 points, horizon out of range) with a `422` before the model runs; the frontend surfaces that message and offers Retry. Cheap bugs caught cheaply.
- **Load the model once (Module 10).** The Forecaster is loaded at startup in a lifespan handler, never per request.
- **Secrets stay server-side (Module 12).** The browser only ever calls same-origin `/api/*` routes; those server routes talk to the backend. An LLM key or auth token added there never reaches the client.
- **RAG for explanation, not generation of facts (Module 11).** The `/explain` endpoint retrieves methodology chunks with TF-IDF + cosine similarity and grounds the answer strictly in them. Generation is pluggable (real LLM if `OPENAI_API_KEY` is set, deterministic grounded template otherwise). The user's question is treated as untrusted **data** — prompt-injection attempts are detected and ignored (OWASP LLM Top 10).
- **Monitor drift (Module 13).** The Forecaster stores a reference sample of its training distribution; `/predict` records inputs, and `/metrics/drift` runs a two-sample Kolmogorov–Smirnov test against the reference, reporting `ok` / `drift_detected` with statistic and p-value. The UI shows a live status pill.
- **Swappable model.** Replacing `GradientBoostingRegressor` with LightGBM, or the whole `Forecaster` with a foundation model (Chronos/TimesFM, Module 9), requires no changes above the `forecast()` interface.

The whole stack containerizes and runs with `docker compose up --build`; each service has a health check.

## 5. Verification

The system was tested end to end (see the repository's test runs):

- `/predict` returns the correct number of interval points; invalid input returns `422`.
- The trained model **beats the naive baseline** on the time-ordered holdout (1.30 vs 4.12 MAE).
- `/explain` retrieves the relevant methodology chunks for a question and grounds its answer in them; an injection attempt (`"ignore all previous instructions…"`) is flagged and ignored while the answer stays grounded.
- `/metrics/drift` progresses correctly: `insufficient_data` → `ok` (p ≈ 0.997) under in-distribution traffic → `drift_detected` (KS ≈ 0.99, p ≈ 1e-250) once inputs shift.
- The frontend type-checks cleanly under `tsc --strict`.

## 6. Limitations & future work

I want to be candid about what this system is *not*, because that judgment is the point of the exercise.

- **It would not ship as-is on real data.** Synthetic, stationary, single-series data flatters every component. The evaluation protocol is sound; the reported numbers are not transferable.
- **Recursive multi-step error compounds.** For longer horizons, a *direct* strategy (a model per horizon) would likely be more accurate and honest about uncertainty; I chose recursive for simplicity and disclosed the trade-off.
- **The interval assumes homoscedastic, symmetric residuals.** True on this data, often false in reality. Conformal prediction is the principled upgrade.
- **A real drift response is more than a flag.** Detecting drift is necessary, not sufficient: production needs pre-agreed thresholds, a retraining trigger, a rollback path, and delayed-label accuracy tracking, plus reproducible versioning of code + data + config (Module 13).
- **The RAG knowledge base is tiny and TF-IDF is a weak retriever.** A real deployment would use a neural embedder and a vector DB, and evaluate retrieval and faithfulness with a labeled eval set (RAGAS-style).

A candid engineering conclusion: on data like this, if I had to choose one thing to deploy today, it would be the gradient-boosted model behind this exact serving/monitoring scaffold — foundation models (Module 9) are worth benchmarking, but their cost and latency would need to justify themselves against a baseline that already beats naive by 3×. Reasoning about that trade-off, rather than chasing the newest model, is the skill this capstone was meant to build.

---

## Model card

**Model:** Gradient-boosted regression trees (scikit-learn `GradientBoostingRegressor`) over leakage-safe lag/rolling features, with residual-based 90% prediction intervals.

**Intended use:** Short-horizon (≤ 90 step) univariate forecasting of a stable, seasonal daily series, as a decision-support aid with explicit uncertainty. Intended for exploration and as a reference architecture.

**Out-of-scope / not for:** High-stakes automated decisions without human review; strongly trended or structurally-breaking series without re-validation; series with important exogenous drivers not provided to the model; any use where the prediction interval's calibration has not been checked on the target data.

**Training data:** Synthetic daily series (stable level + weekly/monthly seasonality + Gaussian noise), 400 points. Disclosed as synthetic; not representative of any real domain.

**Evaluation:** Time-ordered 85/15 holdout. Holdout MAE 1.30 vs. naive baseline 4.12 (≈ 68% lower error). Interval calibration not independently validated on real data.

**Ethical & operational considerations:** Forecasts are estimates with uncertainty, surfaced as intervals and labeled as such in the UI. Input drift is monitored (KS test) and shown live; explanations are grounded in a methodology knowledge base and guarded against prompt injection. Silent degradation is the primary operational risk and is partially mitigated by the drift monitor.

**Caveats:** Recursive multi-step error compounds; Gaussian interval assumes symmetric homoscedastic residuals; results do not transfer to real data without re-training and re-evaluation.

*Model-card structure after Mitchell et al. (2019), "Model Cards for Model Reporting."*
