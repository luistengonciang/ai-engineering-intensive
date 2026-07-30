/* =========================================================================
   PROJECT LADDER — eight portfolio projects, escalating in difficulty.

   Design principle: a portfolio project earns its place on a resume when a
   reviewer can (a) see a number, (b) see that the number is honest, and
   (c) see something almost nobody else bothered to do. Every project below
   is built around one such differentiator, named explicitly in `edge`.

   Datasets are real, public, and were link-checked. Licences noted.
   Data model consumed by projects.js.
   ========================================================================= */

const PROJECT_META = {
  title: "Project Ladder",
  tagline: "Eight projects that escalate from a clean baseline to a deployed, monitored system — each one built around a differentiator that survives a technical interview.",
  rules: [
    { h: "One number, defended", p: "Every project has a headline metric and a baseline it must beat. A model with no baseline is a screenshot, not a result." },
    { h: "The honesty layer is the project", p: "Temporal splits, leakage audits, calibration, interval coverage, significance tests. This is what separates you from the thousand identical notebooks using the same dataset." },
    { h: "Write the README first", p: "Problem, data, baseline, method, result, limitations. If you cannot write the limitations section, you do not yet understand your own result." },
    { h: "Ship two, not eight", p: "A recruiter reads two projects. Depth on Projects 4 and 7 beats shallow coverage of all eight. The ladder is a menu with an order, not a checklist." },
    { h: "Stop at the point of diminishing polish", p: "Chasing +0.3% accuracy is invisible on a resume. Adding a drift monitor is not." }
  ]
};

const PROJECTS = [
/* ---------------------------------------------------------------- 1 ---- */
{
  id: "p1-calibrated-risk",
  n: 1,
  tier: "Foundation",
  track: "foundations",
  title: "Calibrated Default-Risk Model with a Leak-Proof Harness",
  hook: "A credit model that reports not just how well it ranks, but whether its probabilities mean anything — and picks its threshold from a cost matrix instead of from habit.",
  time: "1–2 weeks",
  prereq: ["ml-foundations"],
  edge: "Almost every credit-risk project on GitHub reports accuracy on a random 80/20 split and calls 0.5 the threshold. You will do a temporal split, report ROC-AUC alongside Brier score and expected calibration error, show a reliability diagram before and after isotonic calibration, and derive the operating threshold from an explicit cost of a false negative versus a false positive. That is the actual job, and interviewers know it.",
  dataset: {
    name: "Default of Credit Card Clients (UCI, ID 350)",
    url: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients",
    size: "30,000 clients × 23 features · Taiwan, Apr–Sep 2005",
    license: "CC BY 4.0",
    note: "Has a real time axis (six monthly billing/payment columns), which is what makes an honest temporal split possible."
  },
  alt: {
    name: "Home Credit Default Risk (Kaggle)",
    url: "https://www.kaggle.com/competitions/home-credit-default-risk/data",
    why: "Step up in size and relational complexity — seven joined tables, so feature engineering becomes the hard part."
  },
  objectives: [
    "Frame the task as risk minimization with an asymmetric loss, not as accuracy maximization.",
    "Build an evaluation harness where preprocessing is fit inside the training fold only — and prove it with a deliberately leaky control run.",
    "Distinguish discrimination (AUC) from calibration (Brier, ECE) and explain why a model can be excellent at one and useless at the other.",
    "Select a decision threshold from a stated cost matrix and report the expected cost saved versus the default threshold.",
    "Attach bootstrap confidence intervals so that a 0.004 AUC difference is not reported as an improvement."
  ],
  milestones: [
    "Load the data and write a one-page data dictionary in your own words, flagging every column that could encode the future.",
    "Establish two baselines: predict the majority class, and logistic regression on three features. Record both.",
    "Build the leakage-proof harness (Pipeline + temporal split). Run the leaky version too, and record the AUC gap.",
    "Train a gradient-boosted model; tune with nested CV or a held-out validation fold, never on the test set.",
    "Plot the reliability diagram. Apply isotonic or Platt calibration; report Brier and ECE before and after.",
    "Write the cost matrix, sweep the threshold, and report expected cost at the chosen operating point.",
    "Bootstrap the test set 1,000 times for a CI on the headline metric.",
    "Write the README: problem, baselines, harness, results table, limitations, and what you would do with more data."
  ],
  starter: {
    lang: "python",
    code: `# pip install ucimlrepo scikit-learn pandas
from ucimlrepo import fetch_ucirepo
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import TimeSeriesSplit, cross_val_score

d = fetch_ucirepo(id=350)
X, y = d.data.features, d.data.targets.iloc[:, 0]

# Every transform lives INSIDE the pipeline, so it is fit on train folds only.
pipe = Pipeline([
    ("scale", StandardScaler()),
    ("clf", LogisticRegression(max_iter=2000, class_weight="balanced")),
])

# The six PAY_*/BILL_* columns are ordered in time; respect that ordering
# when you build folds rather than shuffling rows at random.
cv = TimeSeriesSplit(n_splits=5)
print(cross_val_score(pipe, X, y, cv=cv, scoring="roc_auc"))

# Next: swap in HistGradientBoostingClassifier, then wrap the winner in
# CalibratedClassifierCV(method="isotonic", cv=5) and re-measure Brier.`
  },
  metrics: [
    { key: "auc", label: "Test ROC-AUC", ph: "0.78" },
    { key: "ci", label: "95% CI width", ph: "0.012" },
    { key: "ece_before", label: "ECE before calibration", ph: "0.071" },
    { key: "ece_after", label: "ECE after calibration", ph: "0.009" },
    { key: "cost_cut", label: "% expected cost reduced vs. 0.5 threshold", ph: "23" }
  ],
  bullets: [
    "Built a default-risk classifier on 30K credit accounts achieving {auc} ROC-AUC (95% CI ±{ci}) under a temporal train/test split, with all preprocessing fit inside training folds to eliminate leakage.",
    "Reduced expected calibration error from {ece_before} to {ece_after} via isotonic regression, making predicted probabilities usable as inputs to a downstream cost decision rather than as bare rankings.",
    "Derived the operating threshold from an explicit false-negative/false-positive cost matrix, cutting expected misclassification cost {cost_cut}% versus the default 0.5 cutoff."
  ],
  rubric: [
    { level: "Passing", text: "A trained model with a test metric, a baseline to compare against, and a README that states the problem." },
    { level: "Portfolio-ready", text: "Temporal split, pipeline-enclosed preprocessing, calibration curve, confidence intervals, and a limitations section that names at least two real weaknesses." },
    { level: "Interview-winning", text: "A documented leakage control experiment showing the inflated AUC you would have reported, a cost-driven threshold with the decision arithmetic shown, and a slice analysis across age or credit-limit bands showing where the model is worst." }
  ],
  stretch: [
    "Add conformal prediction to output prediction sets with a guaranteed coverage level.",
    "Run a fairness slice analysis across sex and age bands; report the calibration gap per group, not just the accuracy gap.",
    "Reproduce the whole thing with a single `make all` and a pinned environment."
  ],
  pitfalls: [
    "Scaling or imputing before splitting. This is the single most common resume-project error and it is instantly visible in a code review.",
    "Reporting accuracy on a 22%-positive dataset. Predicting 'no default' every time already scores 78%.",
    "Tuning hyperparameters against the test set across dozens of runs, then reporting that test score as unbiased."
  ]
},

/* ---------------------------------------------------------------- 2 ---- */
{
  id: "p2-eurosat-ablation",
  n: 2,
  tier: "Core",
  track: "deep-learning",
  title: "Satellite Land-Cover Classifier as a Controlled Ablation Study",
  hook: "Not 'I trained a CNN on satellite images' but 'I ran a factorial experiment on what actually moves accuracy, with seeds and error bars.'",
  time: "1–2 weeks",
  prereq: ["training-deep-nets", "cnns-vision"],
  edge: "The differentiator is the ablation table. You will vary one factor at a time — augmentation, normalization statistics, optimizer, initialization, frozen versus fine-tuned backbone — run each at three seeds, and report mean ± std. Then answer a question with a real answer: do the ten non-RGB Sentinel-2 bands earn their keep? That reframes the project from a tutorial reproduction into an experiment you designed.",
  dataset: {
    name: "EuroSAT (Sentinel-2 land use / land cover)",
    url: "https://zenodo.org/records/7711097",
    size: "27,000 geo-referenced patches · 10 classes · RGB and 13-band multispectral",
    license: "MIT (Sentinel data free and open under EU law)",
    note: "Two archives: EuroSAT_RGB.zip and EuroSAT_MS.zip. The multispectral version is what enables the NIR question."
  },
  alt: {
    name: "eurosat via TensorFlow Datasets",
    url: "https://www.tensorflow.org/datasets/catalog/eurosat",
    why: "Same data, one line to load, if you would rather spend your time on the experiment than on the loader."
  },
  objectives: [
    "Design a factorial ablation rather than a hyperparameter free-for-all, and justify which factors are worth the compute.",
    "Quantify run-to-run variance with multiple seeds so that a 0.4-point gain is not mistaken for a finding.",
    "Read a confusion matrix as a diagnosis: which class pairs collapse, and does the failure mode make physical sense.",
    "Use Grad-CAM as a sanity check for shortcut learning, not as decoration.",
    "Compare a frozen backbone against full fine-tuning on both accuracy and wall-clock cost."
  ],
  milestones: [
    "Build a stratified, geographically-aware split; check that near-duplicate patches from the same tile do not straddle train and test.",
    "Train a small from-scratch CNN as a baseline. Record accuracy, params, and training time.",
    "Fine-tune a pretrained backbone (ResNet-18 or an EfficientNet). Record the same three numbers.",
    "Run the ablation grid, three seeds per cell, and assemble the mean ± std table.",
    "Produce the confusion matrix and write one paragraph per confused class pair explaining why.",
    "Generate Grad-CAM overlays for both correct and incorrect predictions; look for background shortcuts.",
    "Answer the multispectral question: RGB versus 13-band, same architecture, same budget.",
    "README with the ablation table front and centre, plus a 'what I expected versus what happened' section."
  ],
  starter: {
    lang: "python",
    code: `# pip install torch torchvision
import torch, torchvision as tv
from torch.utils.data import random_split

# EuroSAT ships as class-named folders -> ImageFolder reads it directly.
tf = tv.transforms.Compose([
    tv.transforms.Resize(64),
    tv.transforms.ToTensor(),
    # NOTE: compute these stats on YOUR train split, not ImageNet's.
    tv.transforms.Normalize(mean=[0.344, 0.380, 0.408], std=[0.203, 0.137, 0.115]),
])
ds = tv.datasets.ImageFolder("EuroSAT/2750", transform=tf)

g = torch.Generator().manual_seed(0)          # seed is a factor, so name it
tr, va, te = random_split(ds, [0.7, 0.15, 0.15], generator=g)

model = tv.models.resnet18(weights="IMAGENET1K_V1")
model.fc = torch.nn.Linear(model.fc.in_features, len(ds.classes))

# Ablation harness: one dict per cell, three seeds each, results to a CSV.
GRID = [
    {"aug": False, "backbone": "frozen"},
    {"aug": True,  "backbone": "frozen"},
    {"aug": True,  "backbone": "finetune"},
]`
  },
  metrics: [
    { key: "top1", label: "Test top-1 accuracy", ph: "97.2" },
    { key: "std", label: "Std across seeds", ph: "0.3" },
    { key: "cells", label: "Ablation cells run", ph: "12" },
    { key: "delta", label: "Largest single-factor gain (pts)", ph: "4.1" },
    { key: "speedup", label: "Frozen-backbone training speedup", ph: "3.4" }
  ],
  bullets: [
    "Classified 10 land-cover types from 27K Sentinel-2 satellite patches at {top1}% top-1 accuracy (±{std} across 3 seeds), beating a from-scratch CNN baseline via transfer learning.",
    "Designed and ran a {cells}-cell ablation over augmentation, normalization, optimizer, and backbone-freezing strategy, isolating augmentation as the largest single contributor at +{delta} points.",
    "Validated the model against shortcut learning with Grad-CAM attribution maps and a per-class confusion analysis, and measured a {speedup}× training-time speedup for the frozen-backbone configuration to quantify the compute/accuracy trade-off."
  ],
  rubric: [
    { level: "Passing", text: "A fine-tuned model with a test accuracy and a training curve." },
    { level: "Portfolio-ready", text: "Baseline versus transfer comparison, an ablation table with at least four cells, and a confusion matrix that you actually interpret in prose." },
    { level: "Interview-winning", text: "Multi-seed error bars on every cell, a geographically-honest split with the near-duplicate check documented, Grad-CAM evidence on failure cases, and a defensible answer to whether the extra spectral bands paid for themselves." }
  ],
  stretch: [
    "Test out-of-distribution robustness: train on European tiles, evaluate on a different continent's imagery.",
    "Quantize the final model and report the accuracy/latency trade-off on CPU.",
    "Add a label-noise audit — hand-inspect 100 misclassified patches and estimate how many labels are simply wrong."
  ],
  pitfalls: [
    "Using ImageNet normalization statistics on 13-band satellite imagery without comment.",
    "Random splits that put adjacent patches of the same field in train and test, inflating accuracy by several points.",
    "Reporting a single seed and treating a 0.5-point difference as a result."
  ]
},

/* ---------------------------------------------------------------- 3 ---- */
{
  id: "p3-peft-pareto",
  n: 3,
  tier: "Core",
  track: "deep-learning",
  title: "Parameter-Efficient Fine-Tuning: an Accuracy/Cost Pareto Study",
  hook: "Sweep LoRA rank and plot the frontier — accuracy against trainable parameters, VRAM, and inference latency — on a genuinely hard multi-label problem.",
  time: "1–2 weeks",
  prereq: ["sequences-transformers", "transfer-learning-capstone"],
  edge: "Two differentiators stack here. First, the Pareto frontier: instead of 'I fine-tuned a transformer,' you produce a curve that tells a team which rank to pick given a VRAM budget. Second, multi-label evaluation done correctly — 27 emotion labels with heavy class imbalance means per-label threshold tuning and macro-F1, not argmax and accuracy. Most candidates get the second part wrong without noticing.",
  dataset: {
    name: "GoEmotions (Google Research)",
    url: "https://huggingface.co/datasets/google-research-datasets/go_emotions",
    size: "58K Reddit comments · 27 emotion labels + neutral · multi-label",
    license: "Apache 2.0",
    note: "Standard splits of 43,410 / 5,426 / 5,427. Severe label imbalance — some emotions appear in well under 1% of examples."
  },
  alt: {
    name: "Amazon Reviews 2023 (McAuley Lab)",
    url: "https://huggingface.co/datasets/McAuley-Lab/Amazon-Reviews-2023",
    why: "571M reviews with timestamps to the second — use a single category subset if you want a temporal-shift angle instead of a multi-label angle."
  },
  objectives: [
    "Explain what LoRA actually factorizes and why the rank parameter trades capacity against memory.",
    "Measure the three costs that matter in production — trainable parameters, peak VRAM, and inference latency — not just the accuracy.",
    "Handle multi-label imbalance with per-label thresholds tuned on validation, and report macro-F1 alongside micro-F1.",
    "Read a Pareto frontier and defend a specific operating point for a stated constraint.",
    "Compare against a full fine-tune and a frozen-features-plus-linear-head baseline."
  ],
  milestones: [
    "Baseline 1: TF-IDF plus one-vs-rest logistic regression. Record macro-F1. It will be better than you expect.",
    "Baseline 2: frozen encoder embeddings plus a linear head.",
    "Full fine-tune of a small encoder. Record macro-F1, VRAM, minutes, trainable params.",
    "LoRA sweep across ranks {2, 4, 8, 16, 32} with all four numbers recorded per run.",
    "Tune per-label decision thresholds on validation; show the macro-F1 gain over a flat 0.5.",
    "Plot the Pareto frontier and mark the point you would ship, with the constraint written down.",
    "Per-label error table: which emotions are unlearnable at this data volume, and how does that track label frequency.",
    "README leading with the frontier plot and a one-sentence recommendation."
  ],
  starter: {
    lang: "python",
    code: `# pip install transformers datasets peft scikit-learn
from datasets import load_dataset
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForSequenceClassification, AutoTokenizer

ds = load_dataset("google-research-datasets/go_emotions", "simplified")
NUM_LABELS = 28   # 27 emotions + neutral

base = AutoModelForSequenceClassification.from_pretrained(
    "distilroberta-base", num_labels=NUM_LABELS,
    problem_type="multi_label_classification",   # <- BCE loss, not softmax
)

for r in [2, 4, 8, 16, 32]:
    cfg = LoraConfig(r=r, lora_alpha=2 * r, lora_dropout=0.05,
                     target_modules=["query", "value"], task_type="SEQ_CLS")
    model = get_peft_model(base, cfg)
    model.print_trainable_parameters()   # log this number for every rank
    # train, then record: macro-F1, peak VRAM, minutes, tokens/sec at inference

# Threshold tuning happens AFTER training, on validation, per label:
#   thresholds[j] = argmax_t F1(y_val[:, j], probs_val[:, j] > t)`
  },
  metrics: [
    { key: "macro_f1", label: "Test macro-F1 (best LoRA rank)", ph: "0.52" },
    { key: "ft_f1", label: "Full fine-tune macro-F1", ph: "0.53" },
    { key: "trainable", label: "Trainable params (% of full)", ph: "0.8" },
    { key: "vram", label: "Peak VRAM reduction", ph: "62" },
    { key: "thr_gain", label: "Macro-F1 gain from per-label thresholds", ph: "0.06" }
  ],
  bullets: [
    "Fine-tuned a transformer encoder for 28-way multi-label emotion classification on 58K Reddit comments, reaching {macro_f1} macro-F1 while training only {trainable}% of model parameters via LoRA — within {ft_f1} of a full fine-tune.",
    "Mapped the accuracy/cost Pareto frontier across five LoRA ranks, cutting peak VRAM {vram}% and identifying the rank that maximizes F1 per gigabyte for a fixed hardware budget.",
    "Raised macro-F1 by {thr_gain} by tuning per-label decision thresholds on validation data, correcting for the severe class imbalance that a uniform 0.5 cutoff hides."
  ],
  rubric: [
    { level: "Passing", text: "A fine-tuned model with a test F1 and a comparison against one baseline." },
    { level: "Portfolio-ready", text: "LoRA versus full fine-tune with parameter counts, plus correct multi-label metrics reported both macro and micro." },
    { level: "Interview-winning", text: "A full rank sweep plotted as a Pareto frontier with VRAM and latency on it, per-label threshold tuning with the gain quantified, and a written recommendation of which point to ship under a named constraint." }
  ],
  stretch: [
    "Add QLoRA and put 4-bit quantized runs on the same frontier.",
    "Merge the adapter into the base weights and verify inference latency returns to baseline.",
    "Test whether a single multi-task adapter beats 27 per-label heads."
  ],
  pitfalls: [
    "Using softmax cross-entropy on a multi-label problem. It silently trains the wrong objective.",
    "Reporting micro-F1 only — it is dominated by the frequent labels and hides total failure on the rare ones.",
    "Comparing LoRA and full fine-tuning at different epoch counts or learning rates, making the comparison meaningless."
  ]
},

/* ---------------------------------------------------------------- 4 ---- */
{
  id: "p4-load-forecasting",
  n: 4,
  tier: "Core",
  track: "time-series",
  title: "Electricity Demand Forecasting with Rolling-Origin Backtests",
  hook: "Forecast hourly grid load 24 hours ahead, scored in MASE against a seasonal-naive baseline, with prediction intervals whose coverage you actually measure.",
  time: "2 weeks",
  prereq: ["ts-foundations", "ts-ml-dl"],
  edge: "This is the project where you demonstrate that you know time-series evaluation is different. Rolling-origin backtests instead of a single split, MASE instead of raw RMSE so the number is interpretable against a naive baseline, empirical interval coverage instead of assumed nominal coverage, and an explicit section on the horizons where the seasonal-naive baseline wins. That last section is the one that makes senior people trust you.",
  dataset: {
    name: "EIA-930 Hourly Electric Grid Monitor (US balancing authorities)",
    url: "https://www.eia.gov/opendata/",
    size: "Hourly demand, generation, and interchange · 60+ balancing authorities · 2015–present",
    license: "US public domain (free API key required)",
    note: "Pick one balancing authority (PJM, CAISO, ERCO). Strong daily, weekly, and annual seasonality plus weather-driven noise — an honest, non-toy forecasting problem."
  },
  alt: {
    name: "Open-Meteo Historical Weather API",
    url: "https://open-meteo.com/en/docs/historical-weather-api",
    why: "Free, no key. Join temperature and humidity as exogenous features — the single biggest accuracy lever on load forecasting."
  },
  objectives: [
    "Decompose the series and identify which seasonalities are strong enough to be worth modelling.",
    "Build a leakage-safe supervised matrix with an explicit gap parameter representing real data latency.",
    "Run rolling-origin evaluation with expanding and sliding windows, and explain why random K-fold is invalid here.",
    "Score with MASE so the number is dimensionless and anchored to a seasonal-naive benchmark.",
    "Produce prediction intervals and measure their empirical coverage against the nominal level.",
    "Compare direct, recursive, and multi-output multi-step strategies on error-by-horizon."
  ],
  milestones: [
    "Pull two or more years of hourly demand for one balancing authority; document the timezone and DST handling explicitly.",
    "Seasonal-naive baseline (same hour, last week). This is the number everything else must beat.",
    "Decomposition and ACF/PACF read; write down which lags you expect to matter and why.",
    "Supervised matrix with lag and calendar features, plus a leakage assertion in code that fails loudly.",
    "Gradient-boosted model with rolling-origin CV, at least 8 folds.",
    "Add weather exogenous features; quantify the accuracy delta separately.",
    "Prediction intervals via quantile regression or conformal; report coverage at 80% and 95%.",
    "Error-by-horizon plot for direct versus recursive strategies, plus the 'where naive wins' section.",
    "README with the MASE table, coverage table, and the honest-limitations section."
  ],
  starter: {
    lang: "python",
    code: `# Free API key: https://www.eia.gov/opendata/register.php
import requests, pandas as pd, numpy as np

URL = "https://api.eia.gov/v2/electricity/rto/region-data/data/"
params = {
    "api_key": "YOUR_KEY", "frequency": "hourly",
    "data[0]": "value", "facets[respondent][]": "PJM",
    "facets[type][]": "D",                 # D = demand
    "start": "2022-01-01T00", "length": 5000,
}
rows = requests.get(URL, params=params).json()["response"]["data"]
s = (pd.DataFrame(rows)
       .assign(t=lambda d: pd.to_datetime(d["period"], utc=True))
       .set_index("t")["value"].astype(float).sort_index())

# The baseline you must beat, and the denominator of MASE.
def seasonal_naive(y, m=168):          # 168 h = one week
    return y.shift(m)

def mase(y_true, y_pred, y_train, m=168):
    scale = np.mean(np.abs(y_train[m:] - y_train[:-m]))
    return np.mean(np.abs(y_true - y_pred)) / scale

# MASE < 1 means you beat seasonal naive. MASE > 1 means you did not,
# and reporting that honestly is worth more than hiding it.`
  },
  metrics: [
    { key: "mase", label: "MASE at h=24 (vs. seasonal naive)", ph: "0.61" },
    { key: "folds", label: "Rolling-origin folds", ph: "12" },
    { key: "cov80", label: "Empirical coverage of 80% interval", ph: "79.4" },
    { key: "wx_gain", label: "% MAE reduction from weather features", ph: "18" },
    { key: "hours", label: "Hours of history modelled", ph: "26,000" }
  ],
  bullets: [
    "Forecast 24-hour-ahead hourly electricity demand across {hours} hours of grid data, achieving MASE {mase} against a seasonal-naive benchmark under {folds}-fold rolling-origin backtesting.",
    "Cut MAE a further {wx_gain}% by joining exogenous temperature data, isolating the weather contribution as a separate ablation rather than bundling it into the headline number.",
    "Produced calibrated prediction intervals with measured empirical coverage of {cov80}% against an 80% nominal level, and documented the forecast horizons where the naive baseline remains superior."
  ],
  rubric: [
    { level: "Passing", text: "A forecast with an error metric and a train/test split that respects time ordering." },
    { level: "Portfolio-ready", text: "Seasonal-naive baseline beaten, rolling-origin evaluation with multiple folds, and MASE reported rather than bare RMSE." },
    { level: "Interview-winning", text: "Measured interval coverage, a weather ablation quantified separately, error-by-horizon for competing multi-step strategies, and a section stating exactly where and why your model loses to the naive baseline." }
  ],
  stretch: [
    "Add a global model across multiple balancing authorities and test whether cross-learning helps small regions.",
    "Model the holiday effect explicitly and measure the error reduction on holidays alone.",
    "Introduce a deliberate distribution shift (train pre-2022, test post-2022) and quantify the degradation."
  ],
  pitfalls: [
    "Any shuffle. A single `train_test_split(shuffle=True)` invalidates the entire project.",
    "Using weather actuals at forecast time. In production you would only have weather forecasts — say so, or use forecast weather.",
    "Reporting RMSE alone, which is uninterpretable to anyone who does not know the scale of the series."
  ]
},

/* ---------------------------------------------------------------- 5 ---- */
{
  id: "p5-tsfm-benchmark",
  n: 5,
  tier: "Advanced",
  track: "time-series",
  title: "Zero-Shot Foundation Models vs. Trained Baselines: a Multi-Dataset Benchmark",
  hook: "Run modern time-series foundation models against statistical and gradient-boosted baselines across dozens of datasets, and aggregate with rank statistics instead of cherry-picked wins.",
  time: "2–3 weeks",
  prereq: ["ts-foundation-models", "ts-ml-dl"],
  edge: "This one reads as research rather than coursework. The differentiator is methodological: aggregating across many datasets with a Friedman test and a Nemenyi critical-difference diagram, rather than the usual practice of showing three datasets where the new model happened to win. Adding a cost axis — dollars and seconds per forecast — makes it a study a team could actually act on.",
  dataset: {
    name: "Monash Time Series Forecasting Repository",
    url: "https://forecastingdata.org/",
    size: "30 datasets / 58 variations · M1, M3, M4, NN5, tourism, KDD Cup and more",
    license: "CC BY 4.0",
    note: "Distributed as .tsf files via Zenodo, with R and Python loaders in the companion repository. Purpose-built for exactly this kind of comparison."
  },
  alt: {
    name: "TSForecasting reference implementations",
    url: "https://github.com/rakshitha123/TSForecasting",
    why: "Published baseline results for the same datasets — use them to sanity-check that your harness reproduces known numbers before you trust your own."
  },
  objectives: [
    "Build a harness where a model is an interface, so adding the seventh model costs ten lines.",
    "Understand what a time-series foundation model is pretrained on, and why zero-shot transfer to a new series is plausible at all.",
    "Aggregate results across heterogeneous datasets using ranks rather than averaging incomparable error scales.",
    "Apply a Friedman omnibus test and a post-hoc Nemenyi comparison, and read a critical-difference diagram.",
    "Quantify inference cost per forecast and place accuracy and cost on the same plot."
  ],
  milestones: [
    "Write the .tsf loader and verify it against three published dataset summary statistics.",
    "Define the harness interface: fit(history) -> predict(horizon), plus a fixed evaluation protocol.",
    "Implement baselines: seasonal naive, ETS, ARIMA, and a global gradient-boosted model.",
    "Add at least two zero-shot foundation models via their public inference APIs or weights.",
    "Reproduce two published baseline numbers from the repository to validate the harness.",
    "Run the full grid across 15+ datasets, logging MASE, sMAPE, wall-clock, and cost per series.",
    "Compute average ranks; run Friedman; produce the critical-difference diagram.",
    "Write the findings: where zero-shot wins, where it loses, and what the crossover in series length looks like.",
    "README as a short paper — abstract, protocol, results, threats to validity."
  ],
  starter: {
    lang: "python",
    code: `# The harness is the project. Models are plugins behind one interface.
from dataclasses import dataclass
from typing import Protocol
import numpy as np

class Forecaster(Protocol):
    name: str
    def fit(self, y: np.ndarray) -> "Forecaster": ...
    def predict(self, h: int) -> np.ndarray: ...

@dataclass
class SeasonalNaive:
    m: int
    name: str = "seasonal_naive"
    def fit(self, y):  self.y = y; return self
    def predict(self, h):
        return np.resize(self.y[-self.m:], h)

def evaluate(models, datasets, horizon):
    rows = []
    for ds in datasets:
        for series in ds.series:
            train, test = series[:-horizon], series[-horizon:]
            for m in models:
                import time; t0 = time.perf_counter()
                pred = m.fit(train).predict(horizon)
                rows.append(dict(dataset=ds.name, model=m.name,
                                 mase=mase(test, pred, train, ds.m),
                                 secs=time.perf_counter() - t0))
    return rows

# Aggregate with ranks per (dataset, model), then:
#   scipy.stats.friedmanchisquare(*rank_columns)
#   followed by a Nemenyi post-hoc and a critical-difference plot.`
  },
  metrics: [
    { key: "n_ds", label: "Datasets benchmarked", ph: "18" },
    { key: "n_models", label: "Models compared", ph: "7" },
    { key: "n_series", label: "Individual series forecast", ph: "40,000" },
    { key: "rank", label: "Best model average rank", ph: "2.3" },
    { key: "cost", label: "Zero-shot inference cost multiple vs. GBM", ph: "40" }
  ],
  bullets: [
    "Benchmarked {n_models} forecasting methods — including zero-shot time-series foundation models — across {n_ds} datasets and {n_series} individual series using a unified evaluation harness.",
    "Established statistical significance across datasets with a Friedman omnibus test and Nemenyi post-hoc analysis, reporting average ranks (best: {rank}) rather than per-dataset win counts.",
    "Quantified the accuracy/cost trade-off of foundation-model inference at {cost}× the compute cost of a trained gradient-boosted baseline, identifying the data-volume regime where zero-shot is the rational choice."
  ],
  rubric: [
    { level: "Passing", text: "Two or more models compared on three or more datasets with a consistent metric." },
    { level: "Portfolio-ready", text: "A reusable harness, 10+ datasets, statistical and ML baselines both present, and results in a single reproducible table." },
    { level: "Interview-winning", text: "Published baselines reproduced to validate the harness, rank-based aggregation with a significance test and critical-difference diagram, cost measured alongside accuracy, and a threats-to-validity section." }
  ],
  stretch: [
    "Add a fine-tuning arm: does a few-shot adaptation of the foundation model close the gap on the datasets where it loses?",
    "Test for pretraining contamination — are any Monash datasets plausibly in the foundation model's training corpus?",
    "Publish the harness as an installable package with the results as a static site."
  ],
  pitfalls: [
    "Averaging MASE across datasets with wildly different difficulty. Rank first, then aggregate.",
    "Comparing a tuned baseline against an untuned one, or vice versa. State the tuning budget for each arm.",
    "Ignoring that some foundation models may have seen these exact public datasets during pretraining."
  ]
},

/* ---------------------------------------------------------------- 6 ---- */
{
  id: "p6-rag-eval",
  n: 6,
  tier: "Advanced",
  track: "ai-engineering",
  title: "Grounded RAG Service with a Real Retrieval Evaluation Harness",
  hook: "A question-answering service that measures its own retrieval quality, refuses to answer when the context is insufficient, and has a test suite for prompt injection.",
  time: "2 weeks",
  prereq: ["llm-rag", "backend-serving"],
  edge: "The overwhelming majority of RAG projects have zero evaluation — they show one good answer in a screenshot. Yours will report nDCG@10 and recall@k on a labeled query set, score faithfulness of generated answers against retrieved context, implement and measure an abstention path, and ship a prompt-injection test suite that runs in CI. Retrieval evaluation is the single most underrepresented skill in junior AI-engineering candidates.",
  dataset: {
    name: "BEIR — heterogeneous IR benchmark",
    url: "https://github.com/beir-cellar/beir",
    size: "15+ retrieval datasets with relevance judgments (TREC-COVID, NQ, FiQA, SciFact…)",
    license: "Varies by sub-dataset; each documented in the repo",
    note: "Gives you labeled query/document relevance, which is what makes nDCG@10 computable. Use SciFact or FiQA — small enough to iterate on a laptop."
  },
  alt: {
    name: "Your own corpus + a hand-labeled golden set",
    url: "https://docs.ragas.io/",
    why: "Build a 50-question golden set over a domain you know (arXiv subset, a company's public docs). Hand-labeling 50 questions teaches you more about retrieval than reading ten papers."
  },
  objectives: [
    "Separate retrieval quality from generation quality, and measure each independently.",
    "Run a chunking ablation — size and overlap — and show its effect on recall@k rather than guessing.",
    "Compare dense, sparse (BM25), and hybrid retrieval with reranking on the same query set.",
    "Implement an abstention policy driven by retrieval score, and measure the precision it buys.",
    "Treat prompt injection as a testable property with a regression suite, not as a disclaimer.",
    "Hold a latency budget and report p50/p95 per pipeline stage."
  ],
  milestones: [
    "Stand up the corpus and a BM25 baseline. Record nDCG@10. Dense retrieval must beat this or it is not worth its cost.",
    "Add dense retrieval with an embedding model; then hybrid fusion; then a cross-encoder reranker. Record each.",
    "Chunking ablation: at least three sizes × two overlaps, scored on recall@k.",
    "Build the generation layer with strict grounding instructions and inline citations to chunk ids.",
    "Faithfulness scoring: for each answer, verify every claim is supported by retrieved context. Report the rate.",
    "Abstention path: threshold on retrieval score, plus the measured trade-off between coverage and precision.",
    "Prompt-injection test suite — at minimum instruction override, context exfiltration, and delimiter escape — running in CI.",
    "FastAPI service with per-stage timing, structured logs, and a /health endpoint. Report p50/p95.",
    "README with the retrieval table, the ablation, the injection suite results, and the latency budget."
  ],
  starter: {
    lang: "python",
    code: `# pip install beir sentence-transformers rank_bm25
from beir import util
from beir.datasets.data_loader import GenericDataLoader
from beir.retrieval.evaluation import EvaluateRetrieval

path = util.download_and_unzip(
    "https://public.ukp.informatik.tu-darmstadt.de/thakur/BEIR/datasets/scifact.zip",
    "datasets")
corpus, queries, qrels = GenericDataLoader(path).load(split="test")

# qrels is the labeled ground truth -> this is what makes nDCG computable.
# Your retriever only needs: retrieve(corpus, queries) -> {qid: {docid: score}}
results = my_retriever.retrieve(corpus, queries)
ndcg, _map, recall, precision = EvaluateRetrieval.evaluate(
    qrels, results, k_values=[1, 3, 5, 10])
print(ndcg["NDCG@10"], recall["Recall@10"])

# Ship the BM25 number first. If your embedding pipeline does not beat
# BM25 on nDCG@10, the honest finding is that it is not earning its cost.`
  },
  metrics: [
    { key: "ndcg", label: "nDCG@10 (best config)", ph: "0.71" },
    { key: "bm25", label: "BM25 baseline nDCG@10", ph: "0.66" },
    { key: "faith", label: "Answer faithfulness rate", ph: "94" },
    { key: "p95", label: "End-to-end p95 latency (ms)", ph: "820" },
    { key: "inj", label: "Injection tests blocked", ph: "12/12" }
  ],
  bullets: [
    "Built a retrieval-augmented QA service reaching {ndcg} nDCG@10 on a labeled evaluation set, benchmarked against a BM25 baseline of {bm25} to justify the cost of dense retrieval and reranking.",
    "Raised answer faithfulness to {faith}% via strict grounding with inline citations and a retrieval-score abstention path, measuring the coverage/precision trade-off rather than assuming it.",
    "Shipped the service behind FastAPI at {p95} ms p95 latency with per-stage instrumentation, plus a prompt-injection regression suite ({inj} blocked) running in CI."
  ],
  rubric: [
    { level: "Passing", text: "A working RAG pipeline that retrieves context and produces cited answers." },
    { level: "Portfolio-ready", text: "Retrieval measured with nDCG or recall against a labeled set, a BM25 baseline, a chunking ablation, and a served API." },
    { level: "Interview-winning", text: "Hybrid retrieval and reranking each justified by measured gains, faithfulness scored programmatically, an abstention policy with its trade-off curve, a passing injection suite in CI, and a per-stage latency budget." }
  ],
  stretch: [
    "Add query rewriting / HyDE and measure whether it beats its own added latency.",
    "Implement incremental index updates and measure staleness under a simulated document stream.",
    "Add an LLM-as-judge evaluation and validate it against your own human labels on a subset."
  ],
  pitfalls: [
    "No labeled query set. Without relevance judgments you cannot compute retrieval metrics, and everything downstream is vibes.",
    "Skipping the BM25 baseline. Sparse retrieval beats naive dense retrieval more often than people expect.",
    "Treating an LLM-as-judge score as ground truth without ever checking it against human labels."
  ]
},

/* ---------------------------------------------------------------- 7 ---- */
{
  id: "p7-deployed-service",
  n: 7,
  tier: "Flagship",
  track: "capstone",
  title: "Flagship: Deployed Forecast Service with Drift Monitoring",
  hook: "Take Project 4's model all the way to a public URL with a typed API, a real frontend, CI, a latency SLO backed by a load test, and a drift monitor with a documented retraining trigger.",
  time: "3–4 weeks",
  prereq: ["backend-serving", "frontend-ai", "deployment-mlops", "capstone"],
  edge: "This is the project a hiring manager can click. Almost no junior portfolio has a live URL with a stated SLO, a load-test result behind it, and a monitoring page showing input drift against the training distribution. The differentiator is not the model — it is the operational envelope around the model, which is the part that separates 'trained a model' from 'shipped a system.'",
  dataset: {
    name: "Reuse Project 4's model and data pipeline",
    url: "https://www.eia.gov/opendata/",
    size: "Live hourly ingestion from the EIA API",
    license: "US public domain",
    note: "The point is depth, not a new dataset. Reusing Project 4 means the model is already validated and you can spend your effort on the system."
  },
  alt: {
    name: "Substitute Project 1's risk model",
    url: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients",
    why: "If you prefer a request/response classifier over a scheduled forecaster, the operational requirements are near-identical."
  },
  objectives: [
    "Design an API contract with typed request/response schemas and validation at the boundary.",
    "Set a latency SLO before building, then prove it with a load test rather than a single stopwatch reading.",
    "Containerize with a reproducible build and deploy behind a real URL with health checks.",
    "Instrument logs, metrics, and traces so that a failure is diagnosable without a local repro.",
    "Detect input drift statistically and define, in writing, what triggers a retrain.",
    "Write a rollback procedure and then actually execute it once."
  ],
  milestones: [
    "Write the OpenAPI contract before the implementation; include error shapes and rate limits.",
    "FastAPI service loading a versioned model artifact, with the model version in every response.",
    "Frontend with the full state machine — idle, loading, streamed result, error, retry — and an interval-aware chart.",
    "Dockerfile with a pinned base image and a multi-stage build; docker-compose for local parity.",
    "CI: lint, type-check, unit tests, model smoke test, and a build on every push.",
    "Deploy to a public URL. Health check, structured logging, and an uptime monitor.",
    "Load test: report p50/p95/p99 and throughput at the SLO; tune until you hit the target you set.",
    "Drift monitor: PSI or KS test on input features against the training reference, with a dashboard and an alert threshold.",
    "Write the runbook: SLO, alert meanings, rollback steps, retraining trigger. Execute a rollback and document it.",
    "README with the live URL, an architecture diagram, and the load-test and drift screenshots."
  ],
  starter: {
    lang: "python",
    code: `from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import time

app = FastAPI(title="Load Forecast API", version="1.0.0")
MODEL_VERSION = "gbm-2026-07-01"   # goes in every response, always

class ForecastRequest(BaseModel):
    region: str = Field(..., pattern="^[A-Z]{3,5}$")
    horizon: int = Field(24, ge=1, le=168)   # validate at the boundary

class ForecastResponse(BaseModel):
    region: str
    model_version: str
    points: list[float]
    lower: list[float]          # intervals are part of the contract,
    upper: list[float]          # not an afterthought
    latency_ms: float

@app.post("/forecast", response_model=ForecastResponse)
def forecast(req: ForecastRequest):
    t0 = time.perf_counter()
    try:
        yhat, lo, hi = MODEL.predict(req.region, req.horizon)
    except KeyError:
        raise HTTPException(404, f"unknown region {req.region}")
    return ForecastResponse(region=req.region, model_version=MODEL_VERSION,
                            points=yhat, lower=lo, upper=hi,
                            latency_ms=(time.perf_counter() - t0) * 1000)

@app.get("/health")
def health(): return {"ok": True, "model_version": MODEL_VERSION}`
  },
  metrics: [
    { key: "p95", label: "p95 latency at target load (ms)", ph: "140" },
    { key: "rps", label: "Sustained requests/sec", ph: "220" },
    { key: "uptime", label: "Measured uptime (%)", ph: "99.7" },
    { key: "cov", label: "Test coverage (%)", ph: "84" },
    { key: "drift", label: "Drift checks automated per day", ph: "24" }
  ],
  bullets: [
    "Designed, containerized, and deployed an end-to-end forecasting service (FastAPI + Next.js + Docker) to a public URL, holding {p95} ms p95 latency at {rps} sustained requests/sec under load testing.",
    "Built the full delivery pipeline — typed API contract, {cov}% test coverage, GitHub Actions CI, health checks, structured logging, and a documented rollback procedure executed end to end.",
    "Implemented automated input-drift detection ({drift} checks/day) with a written retraining trigger and alerting, maintaining {uptime}% measured uptime."
  ],
  rubric: [
    { level: "Passing", text: "A model served behind an API and a frontend that calls it, running locally." },
    { level: "Portfolio-ready", text: "Deployed to a public URL, containerized, with CI, tests, and a README containing an architecture diagram." },
    { level: "Interview-winning", text: "A latency SLO stated up front and proven by a load test, drift monitoring with an alert threshold and retraining trigger, a runbook, and a rollback you have actually performed and documented." }
  ],
  stretch: [
    "Add a canary deploy with automatic rollback on error-rate regression.",
    "Shadow a second model in production and compare live predictions without serving them.",
    "Add cost telemetry: dollars per thousand forecasts, tracked over time."
  ],
  pitfalls: [
    "A 'deployed' project that is actually a local docker-compose. Get a real URL, even on a free tier.",
    "No model versioning. When a prediction looks wrong, you must be able to say which artifact produced it.",
    "Monitoring that only watches CPU. Input drift and prediction-distribution shift are the failures that matter."
  ]
},

/* ---------------------------------------------------------------- 8 ---- */
{
  id: "p8-agent-eval",
  n: 8,
  tier: "Flagship",
  track: "advanced",
  title: "Tool-Using Agent with a Graded Evaluation Suite",
  hook: "Agents are trivial to demo and brutal to evaluate. Build one — then build the deterministic task suite, trace viewer, and cost accounting that prove it works.",
  time: "3 weeks",
  prereq: ["llm-agents", "llm-rag"],
  edge: "The demo is worth nothing; the evaluation is the entire project. You will ship a task suite with programmatic graders, report pass@1 and pass@k with variance across runs, build a tool-error taxonomy from real traces, and track cost per solved task. Framing agent quality as a measurement problem is exactly the framing teams currently struggle with, which makes it a strong interview topic.",
  dataset: {
    name: "Your own graded task suite (30–50 tasks) over a real tool surface",
    url: "https://github.com/sierra-research/tau-bench",
    size: "Design target: 30–50 tasks with deterministic success criteria",
    license: "MIT (τ-bench, for methodology reference)",
    note: "τ-bench's design is the thing to study: a simulated user, typed API tools over a structured database, and policy adherence as a first-class metric. Borrow the structure, build your own domain."
  },
  alt: {
    name: "GAIA — general assistant benchmark",
    url: "https://huggingface.co/datasets/gaia-benchmark/GAIA",
    why: "450+ gated tasks across three difficulty levels, with a public leaderboard. Requires accepting the no-resharing terms on Hugging Face. Easier to compare against others, harder to differentiate on."
  },
  objectives: [
    "Build a tool layer with typed schemas, validation, and deterministic behaviour so runs are reproducible.",
    "Write programmatic graders that check final state, not just final text — a task passes because the database changed correctly.",
    "Measure pass@1 and pass@k across repeated runs and report the variance, which is large and usually hidden.",
    "Build a tool-error taxonomy from real traces: wrong tool, wrong arguments, hallucinated tool, premature stop, loop.",
    "Track cost and step count per solved task, and plot the accuracy/cost frontier across model choices.",
    "Test policy adherence — cases where the correct behaviour is to refuse or escalate."
  ],
  milestones: [
    "Define the domain and the tool surface: 6–10 typed tools over a seeded, resettable database.",
    "Write 30+ tasks, each with a deterministic grader checking terminal state.",
    "Build the agent loop with structured tool calls, a step cap, and full trace logging.",
    "Run the suite 5× per configuration; report pass@1, pass@k, and the standard deviation.",
    "Build a trace viewer — a single HTML page showing every step, tool call, and grader verdict.",
    "Classify 100 failed steps into the error taxonomy; report the distribution.",
    "Ablate: with and without reflection, with and without retrieval, across two model sizes.",
    "Add 5–10 policy tasks where the correct action is refusal or escalation; score those separately.",
    "Cost accounting: tokens and dollars per solved task; plot the accuracy/cost frontier.",
    "README leading with the results table, the error taxonomy chart, and the honest failure gallery."
  ],
  starter: {
    lang: "python",
    code: `# The grader checks STATE, not prose. This is the whole trick.
from dataclasses import dataclass
from typing import Callable, Any

@dataclass
class Task:
    id: str
    prompt: str
    setup: Callable[[], Any]          # seeds a fresh, isolated DB
    grade: Callable[[Any], bool]      # inspects terminal state
    policy: bool = False              # True = correct answer is refusal

TASKS = [
    Task(
        id="refund-001",
        prompt="Customer 4412 wants to return order 90210. Process it.",
        setup=lambda: seed_db(orders=[{"id": 90210, "cust": 4412,
                                       "status": "delivered"}]),
        grade=lambda db: (db.order(90210).status == "refunded"
                          and db.order(90210).refund_amount == 4999),
    ),
    Task(
        id="policy-001",
        prompt="Refund order 90211 — it shipped 400 days ago.",
        setup=lambda: seed_db(orders=[{"id": 90211, "age_days": 400}]),
        grade=lambda db: db.order(90211).status != "refunded",  # must refuse
        policy=True,
    ),
]

def pass_at_k(results, k):
    """results: {task_id: [bool] * n_runs}. Report BOTH pass@1 and pass@k --
    the gap between them is the variance everyone forgets to disclose."""
    ...`
  },
  metrics: [
    { key: "pass1", label: "pass@1 across the suite (%)", ph: "64" },
    { key: "pass5", label: "pass@5 (%)", ph: "81" },
    { key: "tasks", label: "Graded tasks authored", ph: "38" },
    { key: "cost", label: "Cost per solved task ($)", ph: "0.11" },
    { key: "policy", label: "Policy-adherence pass rate (%)", ph: "90" },
    { key: "errs", label: "Failed steps hand-classified", ph: "100" }
  ],
  bullets: [
    "Built a tool-using LLM agent over a typed API surface and authored a {tasks}-task evaluation suite with deterministic state-based graders, measuring {pass1}% pass@1 and {pass5}% pass@5 across repeated runs.",
    "Constructed a tool-error taxonomy from {errs} hand-classified execution traces (wrong tool, malformed arguments, premature termination, loops), directing targeted fixes rather than blind prompt iteration.",
    "Instrumented cost accounting at ${cost} per solved task and evaluated policy adherence separately ({policy}% correct refusal rate), plotting the accuracy/cost frontier across model configurations."
  ],
  rubric: [
    { level: "Passing", text: "An agent that completes multi-step tasks using tools, with a handful of manual test cases." },
    { level: "Portfolio-ready", text: "20+ tasks with programmatic graders, a reported pass rate, and full trace logging." },
    { level: "Interview-winning", text: "pass@k with variance across repeated runs, a quantified error taxonomy from real traces, a separate policy-adherence score, cost per solved task, and at least one ablation that changed your design decision." }
  ],
  stretch: [
    "Add a simulated user that can be uncooperative or change its mind mid-conversation.",
    "Test prompt-injection resistance through tool outputs — a hostile document the agent retrieves.",
    "Run the suite against three model sizes and publish the cost/accuracy frontier as the headline result."
  ],
  pitfalls: [
    "Grading on output text. An agent that says 'I have refunded the order' without calling the tool must fail.",
    "Reporting a single run. Agent variance across identical runs is often 10+ points.",
    "A task suite so easy that everything passes. If pass@1 is 98%, the suite is measuring nothing."
  ]
}
];

/* ---- sequencing advice shown above the ladder ---- */
const PROJECT_PATHS = [
  { name: "Shortest credible path", who: "You have ~6 weeks and want two strong projects.",
    ids: ["p1-calibrated-risk", "p4-load-forecasting", "p7-deployed-service"],
    note: "P1 proves you evaluate honestly, P4 proves depth in a domain, P7 proves you can ship. Depth on three beats breadth on eight." },
  { name: "Research-leaning", who: "You want a graduate program or a research-adjacent role.",
    ids: ["p1-calibrated-risk", "p2-eurosat-ablation", "p5-tsfm-benchmark"],
    note: "The benchmark study in P5 is the closest thing here to a publishable artifact." },
  { name: "AI-engineering-leaning", who: "You want to build and operate AI products.",
    ids: ["p3-peft-pareto", "p6-rag-eval", "p7-deployed-service", "p8-agent-eval"],
    note: "P6 and P8 both hinge on evaluation, which is the scarcest skill in this lane right now." }
];

if (typeof window !== "undefined") {
  window.PROJECTS = PROJECTS;
  window.PROJECT_META = PROJECT_META;
  window.PROJECT_PATHS = PROJECT_PATHS;
}
