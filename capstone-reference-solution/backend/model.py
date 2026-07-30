"""
model.py — leakage-safe feature engineering + a Forecaster that produces
probabilistic (interval) forecasts.

This is the reference implementation for the Module 14 capstone. It is
deliberately dependency-light (numpy + scikit-learn) so it runs anywhere;
swap GradientBoostingRegressor for LightGBM, or the whole model for a
foundation model (Chronos/TimesFM), behind the same interface.
"""
from __future__ import annotations
import numpy as np
from dataclasses import dataclass, field
from sklearn.ensemble import GradientBoostingRegressor

LAGS = (1, 2, 3, 7, 14)      # recent past + weekly structure
ROLL = 7                      # rolling-window length


def make_row(series: np.ndarray, i: int, lags=LAGS, roll=ROLL) -> list[float]:
    """Features for predicting series[i+1], using ONLY data up to index i.

    Every feature reads the past — never the target or the future — so the
    training matrix is leakage-free by construction.
    """
    feats = [series[i - l] for l in lags]          # lag features
    window = series[i - roll:i]                     # trailing window (past only)
    feats.append(float(window.mean()))              # local level
    feats.append(float(window.std()))               # local volatility
    return feats


def build_matrix(series: np.ndarray, lags=LAGS, roll=ROLL):
    start = max(max(lags), roll)
    X, y = [], []
    for i in range(start, len(series) - 1):
        X.append(make_row(series, i, lags, roll))
        y.append(series[i + 1])
    return np.asarray(X), np.asarray(y)


@dataclass
class Forecaster:
    """Fits a regressor on engineered features and forecasts recursively
    with residual-based prediction intervals."""
    lags: tuple = LAGS
    roll: int = ROLL
    model: GradientBoostingRegressor = field(default=None)
    sigma: float = 0.0
    reference: list = field(default_factory=list)   # training sample, for drift checks
    min_len: int = field(init=False)

    def __post_init__(self):
        self.min_len = max(max(self.lags), self.roll) + 2

    # ---- training -------------------------------------------------------
    def fit(self, series):
        series = np.asarray(series, dtype=float)
        if len(series) < self.min_len:
            raise ValueError(f"need at least {self.min_len} points, got {len(series)}")
        X, y = build_matrix(series, self.lags, self.roll)
        self.model = GradientBoostingRegressor(random_state=0)
        self.model.fit(X, y)
        # residual std on the training fit -> width of prediction intervals
        resid = y - self.model.predict(X)
        self.sigma = float(resid.std()) or 1e-6
        # keep a reference sample of the training distribution for drift monitoring
        self.reference = [float(v) for v in series]
        return self

    # ---- inference ------------------------------------------------------
    def forecast(self, series, horizon: int = 7, z: float = 1.64):
        """Recursive multi-step forecast. z=1.64 -> ~90% interval.

        Interval widens with the square root of the step to reflect
        compounding uncertainty over the horizon.
        """
        if self.model is None:
            raise RuntimeError("call fit() before forecast()")
        history = list(np.asarray(series, dtype=float))
        if len(history) < self.min_len:
            raise ValueError(f"need at least {self.min_len} points, got {len(history)}")

        out = []
        for step in range(1, horizon + 1):
            arr = np.asarray(history)
            row = np.asarray(make_row(arr, len(arr) - 1, self.lags, self.roll)).reshape(1, -1)
            mean = float(self.model.predict(row)[0])
            band = z * self.sigma * np.sqrt(step)
            out.append({
                "step": step,
                "mean": round(mean, 4),
                "lower": round(mean - band, 4),
                "upper": round(mean + band, 4),
            })
            history.append(mean)            # feed prediction back in (recursive)
        return out
