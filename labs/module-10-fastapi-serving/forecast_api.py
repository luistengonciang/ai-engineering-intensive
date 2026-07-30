from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import joblib

app = FastAPI(title="Forecast API")
model = joblib.load("model.pkl")     # loaded ONCE at import/startup

class PredictRequest(BaseModel):
    series: list[float] = Field(..., min_length=8)   # validated input
    horizon: int = Field(7, ge=1, le=90)

class PredictResponse(BaseModel):
    forecast: list[float]
    horizon: int

@app.get("/health")               # liveness probe for orchestrators
def health():
    return {"status": "ok"}

@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    try:
        yhat = model.forecast(req.series, req.horizon)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
    return PredictResponse(forecast=list(yhat), horizon=req.horizon)