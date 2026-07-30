"""
train.py — trains the Forecaster and saves an artifact (model.pkl).

Runs with zero external data: it synthesizes a realistic daily series
(trend + weekly seasonality + noise) so you can `python train.py` and get
a working model immediately. Point `--csv` at a one-column CSV to train on
your own series instead.

Usage:
    python train.py                 # demo series
    python train.py --csv data.csv  # your own single-column series
"""
import argparse
import numpy as np
import joblib
from model import Forecaster


def demo_series(n: int = 400, seed: int = 0) -> np.ndarray:
    # Stationary-in-level: a stable mean with strong weekly seasonality + noise.
    # Seasonality alone lets the model soundly beat a last-value baseline, and a
    # stable level keeps input-drift monitoring on raw values well-behaved.
    rng = np.random.default_rng(seed)
    t = np.arange(n)
    weekly = 6.0 * np.sin(2 * np.pi * t / 7)
    monthly = 2.5 * np.sin(2 * np.pi * t / 30)
    noise = rng.normal(0, 1.2, n)
    return 50 + weekly + monthly + noise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", type=str, default=None, help="single-column CSV of values")
    ap.add_argument("--out", type=str, default="model.pkl")
    args = ap.parse_args()

    if args.csv:
        series = np.loadtxt(args.csv, delimiter=",").ravel().astype(float)
        print(f"loaded {len(series)} points from {args.csv}")
    else:
        series = demo_series()
        print(f"generated demo series of {len(series)} points")

    # honest, time-aware holdout evaluation before we ship the model
    split = int(0.85 * len(series))
    train, test = series[:split], series[split:]

    fc = Forecaster().fit(train)
    horizon = min(len(test), 14)
    preds = fc.forecast(train, horizon=horizon)
    yhat = np.array([p["mean"] for p in preds])
    ytrue = test[:horizon]

    mae = float(np.mean(np.abs(yhat - ytrue)))
    naive = np.full(horizon, train[-1])                       # last-value baseline
    naive_mae = float(np.mean(np.abs(naive - ytrue)))
    print(f"holdout MAE: {mae:.3f}  |  naive baseline MAE: {naive_mae:.3f}  "
          f"({'BEATS baseline' if mae < naive_mae else 'does NOT beat baseline'})")

    # refit on ALL data for the production artifact
    final = Forecaster().fit(series)
    joblib.dump(final, args.out)
    print(f"saved trained Forecaster -> {args.out}")


if __name__ == "__main__":
    main()
