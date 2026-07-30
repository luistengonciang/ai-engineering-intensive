# Capstone Reference Solution — End-to-End AI Forecasting System

A complete, runnable reference for the **Module 14 capstone**. It is a thin
vertical slice through every layer of the course: data → model → API →
frontend → deployment, with honest evaluation and probabilistic forecasts.

📄 **[CAPSTONE_REPORT.md](CAPSTONE_REPORT.md)** — a worked writeup of this system
against the Module 14 rubric (problem, data, model comparison, architecture,
evaluation, limitations, and a model card). Use it as a template for your own.

```
projects/01-forecasting-capstone/
├── backend/                 FastAPI + scikit-learn forecasting service
│   ├── model.py             leakage-safe features + Forecaster (intervals)
│   ├── train.py             trains + evaluates vs. a naive baseline, saves model.pkl
│   ├── app.py               /health, /predict, /explain, /metrics/drift
│   ├── rag.py               RAG explainer: TF-IDF retrieval + grounded generation
│   ├── drift.py             KS-test input drift monitor
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                Next.js (App Router, TypeScript)
│   ├── app/page.tsx         UI: state machine + inline SVG forecast chart
│   ├── app/api/predict/route.ts   server proxy — keeps secrets off the client
│   └── Dockerfile
└── docker-compose.yml       run the whole stack with one command
```

## Which course modules it demonstrates

| Layer | Module | What to look at |
|-------|--------|-----------------|
| Leakage-safe features + probabilistic forecast | 7–8 | `backend/model.py` |
| Honest, time-aware evaluation vs. baseline | 1, 7 | `backend/train.py` |
| Typed, validated model-serving API | 10 | `backend/app.py` |
| RAG "explain this forecast" (retrieval + grounding + injection guard) | 11 | `backend/rag.py`, `/explain` |
| Data-drift monitoring (KS test) | 13 | `backend/drift.py`, `/metrics/drift` |
| Frontend state machine + client/server secret boundary | 12 | `frontend/app/page.tsx`, `app/api/*/route.ts` |
| Containerization & health checks | 13 | `Dockerfile`s, `docker-compose.yml` |

## API endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET`  | `/health` | Liveness/readiness probe |
| `POST` | `/predict` | Probabilistic forecast (`lower`/`mean`/`upper` per step) |
| `POST` | `/explain` | Forecast **+** a RAG-grounded natural-language explanation |
| `GET`  | `/metrics/drift` | Live input-drift status vs. the training distribution |

**RAG explainer (`/explain`, Module 11).** Retrieves methodology chunks with
TF-IDF + cosine similarity, grounds the answer strictly in them, and treats the
user's question as untrusted data — prompt-injection attempts (`"ignore previous
instructions…"`) are flagged and ignored. Generation is pluggable: set
`OPENAI_API_KEY` (and `pip install openai`) to use a real LLM; otherwise it falls
back to a deterministic, grounded template so the endpoint always works offline.
Swap the TF-IDF retriever for a neural embedder + vector DB behind the same
`retrieve()` interface.

**Drift monitor (`/metrics/drift`, Module 13).** The Forecaster stores a
reference sample of its training distribution; each `/predict` call records its
inputs, and the endpoint runs a two-sample Kolmogorov–Smirnov test against the
reference, reporting `ok` / `drift_detected` with the KS statistic and p-value.

## Run it — option A: local (no Docker)

**Backend**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python train.py                 # trains, prints holdout MAE vs. baseline, writes model.pkl
uvicorn app:app --reload        # http://127.0.0.1:8000  (interactive docs at /docs)
```

**Frontend** (in a second terminal)
```bash
cd frontend
npm install
npm run dev                     # http://localhost:3000
```
Open http://localhost:3000, press **Forecast**, and you'll see the model's
prediction with a 90% interval, charted.

## Run it — option B: Docker (whole stack)

```bash
docker compose up --build
# frontend: http://localhost:3000   backend: http://localhost:8000/docs
```

## Design notes (the "why")

- **Probabilistic, not point.** The API returns `lower / mean / upper`. Intervals
  widen with the horizon (`z · σ · √step`) because recursive-forecast error
  compounds — users should see the uncertainty, not a single confident line.
- **Beat the baseline or don't ship.** `train.py` compares the model to a
  last-value naive forecast on a time-ordered holdout and prints whether it wins.
- **Validate at the boundary.** Pydantic rejects malformed input with a `422`
  before the model runs; the frontend surfaces that message and offers Retry.
- **Secrets stay server-side.** The browser calls `/api/predict`; only that
  server route talks to the backend. Swap in an LLM key or auth token there and
  it never reaches the client.
- **Swap the model freely.** Replace `GradientBoostingRegressor` with LightGBM,
  or the whole `Forecaster` with a foundation model (Chronos/TimesFM), behind
  the same `forecast()` interface — nothing else changes.

## Make it yours

Train on your own data: a single-column CSV, oldest value first.
```bash
python train.py --csv your_series.csv
```
Then extend it: add a RAG "explain this forecast" endpoint (Module 11), wire a
drift monitor over incoming requests (Module 13), and deploy to Cloud Run / Fly /
Railway. Write the report and model card as specified in the Module 14 assignment.
