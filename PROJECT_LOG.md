# Project Log

A running, dated record of what got built, changed, or learned in this repo —
most recent first. It's the fast way to see what's here without reading every
README, and the place new work gets a paper trail.

## How to add an entry

Copy this template to the top of the **Entries** list below whenever you ship
a new project, lab, or notable finding — including anything too small for its
own folder (a benchmark result, a failed approach, a config that mattered).

```
### YYYY-MM-DD — Title
**Type:** Project / Lab / Finding / Infra
**Where:** relative/path/
**What:** one or two sentences on what was built, changed, or discovered.
**Why it matters:** the takeaway — a number, a comparison, a lesson learned.
**Links:** README.md / report / PR
```

## Entries

### 2026-07-30 — Lab 2 completed: NumPy backprop verified against PyTorch
**Type:** Lab
**Where:** `labs/module-02-autograd-from-scratch/`
**What:** Extended the NumPy-only spiral-classifier notebook to finish all
five original lab tasks: a finite-difference gradient check (max relative
error ≈ 5.8e-9), a PyTorch `nn.Module` reimplementation initialized from the
identical weights and trained on the identical split for a direct comparison,
a nonlinearity ablation, and a 3-point learning-rate sweep with written analysis.
**Why it matters:** closes the gap the first version left open (NumPy-only,
no autograd comparison) and is independent evidence the hand-derived backward
pass is correct, not just plausible-looking.
**Links:** [labs/module-02-autograd-from-scratch/README.md](labs/module-02-autograd-from-scratch/README.md)

### 2026-07-30 — Repository restructured for portfolio review
**Type:** Infra
**Where:** repo root
**What:** Reorganized into the course site (root), `projects/`, `labs/`, and
`legacy/`; moved GitHub Actions to the repo root so CI actually runs (it was
sitting in a subfolder and never triggering) and added a test job for the
second capstone, which had none; added this log, a LICENSE, and per-folder READMEs.
**Why it matters:** recruiters can now find shipped projects, lab work, and the
course site as three clearly separated things, and both capstones now get a
CI badge instead of silently untested code.
**Links:** [README.md](README.md), [.github/workflows/ci.yml](.github/workflows/ci.yml)

### 2026-07-30 — AI Engineering Intensive course site (initial commit)
**Type:** Project
**Where:** repo root (`index.html`, `course-data.js`, `visuals.js`, …)
**What:** A full interactive course site built on top of a 14-day syllabus:
18 modules across 6 tracks, 18 in-browser Python playgrounds (Pyodide), a
26-panel animated visualiser where every number on screen is computed live
against an independent reference implementation, an 8-project portfolio ladder
with a resume-bullet generator, spaced-repetition flashcards, and a final exam.
**Why it matters:** this is itself a full-stack engineering + instructional
design project, not just a record of taking a course — vanilla JS, no build
step, ~360KB animation engine, and numbers that are checked, not hard-coded.
**Links:** [README.md](README.md)

### 2026-07-29 — Lab: neural net forward/backward pass from scratch (Module 2)
**Type:** Lab
**Where:** `labs/module-02-autograd-from-scratch/`
**What:** A 3-layer ReLU/softmax network trained on a synthetic spiral dataset,
with the forward pass, cross-entropy loss, and backward pass coded by hand in
NumPy (no autograd), evaluated on a proper train/val/test split.
**Why it matters:** doing backprop by hand once is why `loss.backward()`
isn't a black box later.
**Links:** [labs/module-02-autograd-from-scratch/README.md](labs/module-02-autograd-from-scratch/README.md)

### 2026-07-26 — Labs: feature engineering and a data-leakage demo (Module 1)
**Type:** Lab
**Where:** `labs/module-01-ml-refresher/`
**What:** Engineered geographic/ratio features (incl. a train-only-fit K-Means
cluster) on top of the Module 1 baseline; separately, a paired clean-vs-leaky
scaler comparison that prints the exact R² inflation caused by fitting a
scaler before the train/test split instead of after.
**Why it matters:** turns "don't leak your training data" from a warning into
a measured number.
**Links:** [labs/module-01-ml-refresher/README.md](labs/module-01-ml-refresher/README.md)

### 2026-07-25 — Labs: baseline model comparison, bias–variance curve, FastAPI pattern
**Type:** Lab
**Where:** `labs/module-01-ml-refresher/`, `labs/module-10-fastapi-serving/`
**What:** California-housing baseline comparison (dummy → linear/polynomial →
LightGBM → XGBoost) with a proper 60/20/20 split; the classic bias–variance
U-curve on a noisy sine across polynomial degree 1–16; a minimal FastAPI
model-serving pattern (validated request/response schema, model loaded once
at startup).
**Why it matters:** established the evaluation habits (split first, baseline
first) that the later feature-engineering and leakage labs build on.
**Links:** [labs/module-01-ml-refresher/README.md](labs/module-01-ml-refresher/README.md), [labs/module-10-fastapi-serving/README.md](labs/module-10-fastapi-serving/README.md)

### 2026-07-24 — Capstone 1: end-to-end forecasting system
**Type:** Project
**Where:** `projects/01-forecasting-capstone/`
**What:** FastAPI + scikit-learn forecasting service with leakage-safe
features and prediction intervals, a Next.js frontend, a RAG-based "explain
this forecast" endpoint, KS-test input drift monitoring, Docker Compose, and CI.
**Why it matters:** a thin, honestly-evaluated vertical slice through every
course layer (data → model → API → frontend → deployment), not a notebook.
**Links:** [projects/01-forecasting-capstone/README.md](projects/01-forecasting-capstone/README.md), [CAPSTONE_REPORT.md](projects/01-forecasting-capstone/CAPSTONE_REPORT.md)

### 2026-07-24 — Capstone 2: Retrieval-Augmented Generation document Q&A
**Type:** Project
**Where:** `projects/02-rag-qa-capstone/`
**What:** A runnable RAG service — chunk → TF-IDF embed → retrieve → ground →
answer with citations, pluggable between a deterministic extractive answerer
and a real LLM (`OPENAI_API_KEY`), with a single-file frontend and a pytest suite.
**Why it matters:** demonstrates the RAG pipeline end to end, including the
retrieval-grounding step that keeps answers tied to the source corpus.
**Links:** [projects/02-rag-qa-capstone/README.md](projects/02-rag-qa-capstone/README.md)
