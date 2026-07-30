# Projects

The runnable, deployable work in this repo — each one a complete slice
through data → model → API → frontend, not a notebook. For smaller, rougher
exercises see [`../labs/`](../labs/); for the full timeline of what was built
when, see [`../PROJECT_LOG.md`](../PROJECT_LOG.md).

| # | Project | Stack | What it demonstrates |
|---|---|---|---|
| 01 | [`01-forecasting-capstone/`](01-forecasting-capstone/) | FastAPI, scikit-learn, Next.js/TypeScript, Docker | Leakage-safe forecasting with prediction intervals, a RAG "explain this forecast" endpoint, KS-test drift monitoring, containerized deployment, CI |
| 02 | [`02-rag-qa-capstone/`](02-rag-qa-capstone/) | FastAPI, scikit-learn (TF-IDF), pytest | Retrieval-Augmented Generation document Q&A: chunk → embed → retrieve → ground → cite, pluggable to a real LLM |

Each project's own `README.md` has exact run instructions, its endpoint list,
and (for #1) a `CAPSTONE_REPORT.md` written against a grading rubric —
useful as a template for writing up any future project here.

## Adding a new project

Create `projects/NN-short-name/` (next number in sequence), give it its own
`README.md` (what it is, how to run it, what it demonstrates), add a row to
the table above, and add an entry to [`../PROJECT_LOG.md`](../PROJECT_LOG.md).
If it has a Python backend with tests, add a matching job to
[`../.github/workflows/ci.yml`](../.github/workflows/ci.yml) so it gets a CI badge too.
