# Module 1 — ML Refresher

Four standalone scripts on the same theme: evaluate models honestly, and know
exactly where a reported number came from. Run with `python <file>.py`
(needs `numpy`, `pandas`, `scikit-learn`, `lightgbm`, `xgboost`, `matplotlib`).

| Script | What it shows |
|---|---|
| [`baseline_model_comparison.py`](baseline_model_comparison.py) | California housing, split **before** any preprocessing (train/val/test). A dummy-mean baseline, then polynomial ridge, linear regression, LightGBM, and XGBoost compared on the same validation split. LightGBM wins; final held-out test performance: RMSE ≈ 0.46 (~$46k), R² ≈ 0.83. |
| [`feature_engineering_housing.py`](feature_engineering_housing.py) | Same dataset, now with engineered features on top of the `baseline_model_comparison.py` pipeline: room/bedroom ratios, distance to LA/SF, and a geographic K-Means cluster (fit on train only, applied to val/test) — feeding a single LightGBM model. |
| [`bias_variance_tradeoff.py`](bias_variance_tradeoff.py) | The classic U-curve, made concrete: polynomial degree 1→16 fit to a noisy sine, train RMSE monotonically falling while test RMSE bottoms out and then rises — the rise *is* overfitting. Plots both curves and marks the sweet spot. |
| [`data_leakage_demo.py`](data_leakage_demo.py) | Runs the same LightGBM pipeline two ways — scaler fit on train only vs. scaler fit on the full dataset before splitting — and prints the artificial R² gain / RMSE drop the leaky version produces. Makes leakage's effect on a reported metric visible as a number, not just a warning. |

**Takeaway carried into the rest of the course:** every later "how good is this
model" number in this repo (the two capstones especially) is a validation- or
test-set number computed *after* any fitting step that touches the data,
never before.
