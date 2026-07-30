"""
app.py — FastAPI service wrapping the Forecaster.

Reference backend for the Module 14 capstone. Demonstrates the production
patterns from Module 10: load the model ONCE at startup, validate input at
the boundary with Pydantic, return typed responses, expose a health check,
and handle errors explicitly.

Run:
    python train.py          # produces model.pkl
    uvicorn app:app --reload # serves at http://127.0.0.1:8000  (docs at /docs)
"""
from __future__ import annotations
from contextlib import asynccontextmanager
from pathlib import Path

import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from model import Forecaster  # noqa: F401  (needed for joblib to unpickle)
from rag import Explainer
from drift import DriftMonitor

MODEL_PATH = Path(__file__).parent / "model.pkl"
STATE: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # load the model exactly once, at startup — never per request
    if not MODEL_PATH.exists():
        raise RuntimeError("model.pkl not found — run `python train.py` first")
    model = joblib.load(MODEL_PATH)
    STATE["model"] = model
    STATE["explainer"] = Explainer()                              # RAG (Module 11)
    STATE["drift"] = DriftMonitor(getattr(model, "reference", []))  # drift (Module 13)
    yield
    STATE.clear()


app = FastAPI(title="Capstone Forecast API", version="1.0.0", lifespan=lifespan)

# allow the Next.js dev frontend to call us during development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- schemas (validation happens here, before the model runs) ----------
class PredictRequest(BaseModel):
    series: list[float] = Field(..., min_length=16,
                                description="Historical values, oldest first (>= 16 points).")
    horizon: int = Field(7, ge=1, le=90, description="Steps ahead to forecast.")


class Point(BaseModel):
    step: int
    mean: float
    lower: float
    upper: float


class PredictResponse(BaseModel):
    horizon: int
    forecast: list[Point]


class ExplainRequest(BaseModel):
    series: list[float] = Field(..., min_length=16)
    horizon: int = Field(7, ge=1, le=90)
    question: str | None = Field(None, max_length=500,
                                 description="Optional user question about the forecast.")


class ExplainResponse(BaseModel):
    explanation: str
    retrieved: list[dict]
    grounded: bool
    injection_flagged: bool
    generator: str
    forecast: list[Point]


# ---- endpoints ----------------------------------------------------------
@app.get("/health")
def health():
    """Liveness/readiness probe for orchestrators."""
    return {"status": "ok", "model_loaded": "model" in STATE}


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    model: Forecaster = STATE.get("model")
    if model is None:
        raise HTTPException(status_code=503, detail="model not loaded")
    try:
        fc = model.forecast(req.series, horizon=req.horizon)
    except ValueError as e:                      # bad input -> 422
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:                        # anything else -> 500
        raise HTTPException(status_code=500, detail=f"inference error: {e}")
    # record inputs for drift monitoring (Module 13)
    if "drift" in STATE:
        STATE["drift"].observe(req.series)
    return PredictResponse(horizon=req.horizon, forecast=fc)


@app.post("/explain", response_model=ExplainResponse)
def explain(req: ExplainRequest):
    """Forecast + a RAG-grounded natural-language explanation (Module 11).

    Retrieves methodology chunks relevant to the question, grounds the answer
    in them, and guards against prompt injection in the user's question.
    """
    model: Forecaster = STATE.get("model")
    explainer: Explainer = STATE.get("explainer")
    if model is None or explainer is None:
        raise HTTPException(status_code=503, detail="service not ready")
    try:
        fc = model.forecast(req.series, horizon=req.horizon)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if "drift" in STATE:
        STATE["drift"].observe(req.series)
    result = explainer.explain(fc, question=req.question, series_tail=req.series[-14:])
    return ExplainResponse(forecast=fc, **result)


@app.get("/metrics/drift")
def drift_metrics():
    """Live input-drift status vs. the training distribution (Module 13)."""
    monitor = STATE.get("drift")
    if monitor is None:
        raise HTTPException(status_code=503, detail="monitor not ready")
    return monitor.report()
