"""
drift.py — input data-drift monitoring (Module 13).

ML systems fail silently: the code runs fine while predictions quietly
degrade because the incoming data no longer resembles the training data.
This monitor compares recent request inputs against the training reference
distribution using a two-sample Kolmogorov-Smirnov test and flags drift.

In production you'd persist observations and run this on a schedule; here we
keep a rolling in-memory buffer so the /metrics/drift endpoint is live.
"""
from __future__ import annotations
from collections import deque

import numpy as np
from scipy import stats


class DriftMonitor:
    def __init__(self, reference: list[float], window: int = 500, alpha: float = 0.01):
        # reference = the training distribution the model learned from
        self.reference = np.asarray(reference, dtype=float)
        self.alpha = alpha                       # stricter than 0.05 to limit false alarms
        self.buffer: deque[float] = deque(maxlen=window)
        self.requests = 0

    def observe(self, series: list[float]) -> None:
        """Record the values from an incoming prediction request."""
        self.requests += 1
        for v in series:
            self.buffer.append(float(v))

    def report(self) -> dict:
        n = len(self.buffer)
        if n < 30 or self.reference.size < 30:
            return {
                "status": "insufficient_data",
                "observed_points": n,
                "requests_seen": self.requests,
                "message": "need at least 30 observed points to assess drift",
            }
        observed = np.asarray(self.buffer)
        ks_stat, p = stats.ks_2samp(self.reference, observed)
        drifted = bool(p < self.alpha)
        return {
            "status": "drift_detected" if drifted else "ok",
            "drifted": drifted,
            "ks_statistic": round(float(ks_stat), 4),
            "p_value": float(f"{p:.6g}"),
            "alpha": self.alpha,
            "observed_points": n,
            "requests_seen": self.requests,
            "reference_mean": round(float(self.reference.mean()), 3),
            "observed_mean": round(float(observed.mean()), 3),
            "message": ("Recent inputs differ significantly from the training "
                        "distribution — investigate and consider retraining."
                        if drifted else
                        "Recent inputs are consistent with the training distribution."),
        }
