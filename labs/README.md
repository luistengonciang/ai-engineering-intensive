# Labs

Hands-on exercises done while working through the course, one folder per
module. These are smaller and rougher than the [`projects/`](../projects/) —
a lab is where an idea from a lesson gets typed out and run once; a project is
the same idea built into something that actually ships. Each lab folder has
its own README explaining what the script(s) inside demonstrate and, where it
matters, what number came out.

| Module | Folder | Theme |
|---|---|---|
| 1 — ML Refresher | [`module-01-ml-refresher/`](module-01-ml-refresher/) | Honest evaluation: baselines, bias–variance, feature engineering, data leakage |
| 2 — Deep Learning Foundations | [`module-02-autograd-from-scratch/`](module-02-autograd-from-scratch/) | Backprop by hand in NumPy, gradient-checked, then verified against a PyTorch reimplementation |
| 10 — Full-Stack Backend | [`module-10-fastapi-serving/`](module-10-fastapi-serving/) | Minimal FastAPI model-serving pattern |

## Running a lab

Each `.py` file is standalone — `python <file>.py` after installing whatever
it imports (mostly `numpy`, `pandas`, `scikit-learn`, `lightgbm`, `xgboost`,
`matplotlib`; no per-lab `requirements.txt`, they're small enough to eyeball).
The one notebook opens with `jupyter notebook <file>.ipynb`.

## Adding a new lab

Create `labs/module-NN-short-name/`, drop the script(s)/notebook in, write a
short README (what it does, what to run, what the output actually shows —
copy the format used in the existing module folders), add a row to the table
above, and add an entry to [`PROJECT_LOG.md`](../PROJECT_LOG.md).
