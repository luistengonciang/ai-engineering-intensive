# Module 10 — Model Serving with FastAPI

[`forecast_api.py`](forecast_api.py) — the minimal shape of a model-serving
endpoint: a Pydantic request/response schema (with field validation — `series`
must have at least 8 points, `horizon` is clamped to 1–90), a model loaded
once at import time rather than per-request, a `/health` liveness probe, and
errors from the model translated into a proper `422` instead of a raw 500.

This file is illustrative — it expects a `model.pkl` in its working directory
and won't run standalone. The full working version of this pattern (real
model, real training pipeline, extra endpoints for explanation and drift) is
[`projects/01-forecasting-capstone/backend/app.py`](../../projects/01-forecasting-capstone/backend/app.py).
