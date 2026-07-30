#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generates a self-contained interactive HTML course:
"2-Week AI Intensive: Deep Learning, Time Series & Full-Stack AI"
"""
import os, html

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

TRACKS = {
    "setup":  {"label": "Foundations", "color": "#64748b"},
    "dl":     {"label": "Deep Learning", "color": "#2563eb"},
    "ts":     {"label": "Time Series", "color": "#7c3aed"},
    "fs":     {"label": "Full-Stack AI", "color": "#059669"},
    "cap":    {"label": "Capstone", "color": "#d97706"},
}

BASE_CSS = """
:root{
  --bg:#f8fafc; --card:#ffffff; --text:#0f172a; --muted:#475569;
  --border:#e2e8f0; --accent:#2563eb; --code-bg:#0f172a; --code-text:#e2e8f0;
  --good:#16a34a; --bad:#dc2626;
}
*{box-sizing:border-box;}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  background:var(--bg);color:var(--text);line-height:1.6;}
.topbar{background:var(--card);border-bottom:1px solid var(--border);padding:14px 24px;
  display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:10;}
.topbar a{color:var(--accent);text-decoration:none;font-weight:600;font-size:14px;}
.topbar .brand{font-weight:700;font-size:15px;color:var(--text);}
.container{max-width:840px;margin:0 auto;padding:32px 24px 80px;}
.badge{display:inline-block;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;
  color:#fff;letter-spacing:.02em;text-transform:uppercase;}
h1{font-size:28px;margin:16px 0 4px;}
.meta{color:var(--muted);font-size:14px;margin-bottom:28px;}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:24px 28px;margin-bottom:20px;}
.card h2{font-size:19px;margin-top:0;border-bottom:2px solid var(--border);padding-bottom:10px;}
.card h3{font-size:16px;color:var(--accent);margin-bottom:6px;}
.card ul{padding-left:20px;} .card li{margin-bottom:6px;}
p{margin:0 0 12px;}
pre{background:var(--code-bg);color:var(--code-text);padding:16px 18px;border-radius:8px;
  overflow-x:auto;font-size:13px;line-height:1.5;margin:12px 0;}
code{font-family:"SF Mono",Menlo,Consolas,monospace;}
.exercise{border-left:4px solid var(--accent);}
.exercise ol{padding-left:20px;} .exercise li{margin-bottom:8px;}
.quiz-q{margin-bottom:22px;padding-bottom:18px;border-bottom:1px solid var(--border);}
.quiz-q:last-child{border-bottom:none;}
.q-text{font-weight:600;margin-bottom:10px;}
.options{display:flex;flex-direction:column;gap:8px;}
.opt{text-align:left;padding:10px 14px;border:1px solid var(--border);border-radius:8px;
  background:#fff;cursor:pointer;font-size:14px;color:var(--text);transition:all .15s;}
.opt:hover{border-color:var(--accent);}
.opt.correct{background:#f0fdf4;border-color:var(--good);color:var(--good);font-weight:600;}
.opt.wrong{background:#fef2f2;border-color:var(--bad);color:var(--bad);}
.explain{display:none;margin-top:10px;font-size:13.5px;color:var(--muted);background:#f1f5f9;
  padding:10px 12px;border-radius:8px;}
.resources a{color:var(--accent);}
.pagenav{display:flex;justify-content:space-between;margin-top:28px;}
.pagenav a{padding:10px 18px;border-radius:8px;background:var(--accent);color:#fff;
  text-decoration:none;font-weight:600;font-size:14px;}
.pagenav a.disabled{background:var(--border);color:var(--muted);pointer-events:none;}
.pagenav a.secondary{background:transparent;color:var(--accent);border:1px solid var(--border);}
"""

QUIZ_JS = """
document.querySelectorAll('.quiz-q').forEach(function(q){
  var correct = parseInt(q.dataset.correct, 10);
  var opts = q.querySelectorAll('.opt');
  opts.forEach(function(btn){
    btn.addEventListener('click', function(){
      if (q.dataset.answered) return;
      q.dataset.answered = '1';
      var idx = parseInt(btn.dataset.idx, 10);
      if (idx === correct) { btn.classList.add('correct'); }
      else {
        btn.classList.add('wrong');
        q.querySelector('.opt[data-idx="'+correct+'"]').classList.add('correct');
      }
      var ex = q.querySelector('.explain');
      if (ex) ex.style.display = 'block';
    });
  });
});
"""

def esc(s):
    return html.escape(s, quote=False)

def render_lesson(sections):
    out = []
    for sec in sections:
        out.append(f'<h3>{esc(sec["h"])}</h3>')
        for p in sec.get("p", []):
            out.append(f"<p>{p}</p>")
        if "code" in sec:
            out.append(f'<pre><code>{esc(sec["code"])}</code></pre>')
    return "\n".join(out)

def render_quiz(items):
    out = []
    for q in items:
        opts_html = "\n".join(
            f'<button class="opt" data-idx="{i}">{esc(o)}</button>'
            for i, o in enumerate(q["options"])
        )
        out.append(f"""
<div class="quiz-q" data-correct="{q['correct']}">
  <p class="q-text">{esc(q['q'])}</p>
  <div class="options">{opts_html}</div>
  <p class="explain">{esc(q['explain'])}</p>
</div>""")
    return "\n".join(out)

def render_exercise(ex):
    steps = "\n".join(f"<li>{s}</li>" for s in ex["steps"])
    return f"<p>{ex.get('intro','')}</p><ol>{steps}</ol>"

def render_resources(res):
    if not res:
        return ""
    items = "\n".join(f'<li><a href="{r["url"]}" target="_blank" rel="noopener">{esc(r["text"])}</a></li>' for r in res)
    return f'<div class="card resources"><h2>Resources</h2><ul>{items}</ul></div>'

def render_page(m, prev_file, next_file):
    track = TRACKS[m["track"]]
    objectives = "\n".join(f"<li>{o}</li>" for o in m["objectives"])
    prev_link = f'<a class="secondary" href="{prev_file}">&larr; Previous</a>' if prev_file else '<a class="secondary disabled" href="#">&larr; Previous</a>'
    next_link = f'<a href="{next_file}">Next &rarr;</a>' if next_file else '<a href="index.html">Back to Syllabus</a>'
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Day {m['day']} — {esc(m['title'])}</title>
<style>{BASE_CSS}</style>
</head>
<body>
<div class="topbar">
  <span class="brand">2-Week AI Intensive</span>
  <a href="index.html">&larr; Syllabus</a>
</div>
<div class="container">
  <span class="badge" style="background:{track['color']}">{track['label']} · Day {m['day']}/14</span>
  <h1>{esc(m['title'])}</h1>
  <div class="meta">Estimated time: {m['hours']}</div>

  <div class="card">
    <h2>Learning Objectives</h2>
    <ul>{objectives}</ul>
  </div>

  <div class="card lesson">
    <h2>Lesson</h2>
    {render_lesson(m['lesson'])}
  </div>

  <div class="card exercise">
    <h2>Hands-On Exercise (do this in Claude Code)</h2>
    {render_exercise(m['exercise'])}
  </div>

  <div class="card">
    <h2>Check Your Understanding</h2>
    {render_quiz(m['quiz'])}
  </div>

  {render_resources(m.get('resources', []))}

  <div class="pagenav">
    {prev_link}
    {next_link}
  </div>
</div>
<script>{QUIZ_JS}</script>
</body>
</html>"""

def render_index(modules):
    cards = []
    for m in modules:
        track = TRACKS[m["track"]]
        cards.append(f"""
<a href="{m['file']}" class="daycard">
  <span class="badge" style="background:{track['color']}">{track['label']}</span>
  <div class="dc-day">Day {m['day']}</div>
  <div class="dc-title">{esc(m['title'])}</div>
  <div class="dc-hours">{m['hours']}</div>
</a>""")
    legend = "".join(
        f'<span class="legend-item"><span class="dot" style="background:{v["color"]}"></span>{v["label"]}</span>'
        for v in TRACKS.values()
    )
    extra_css = """
.hero{padding:40px 0 8px;text-align:left;}
.hero h1{font-size:32px;margin-bottom:8px;}
.hero p{color:var(--muted);font-size:15px;max-width:640px;}
.legend{display:flex;gap:18px;flex-wrap:wrap;margin:20px 0 28px;font-size:13px;color:var(--muted);}
.legend-item{display:flex;align-items:center;gap:6px;}
.dot{width:10px;height:10px;border-radius:50%;display:inline-block;}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;}
.daycard{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:18px 20px;
  text-decoration:none;color:var(--text);display:flex;flex-direction:column;gap:6px;transition:transform .15s, box-shadow .15s;}
.daycard:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(15,23,42,.08);}
.dc-day{font-size:13px;color:var(--muted);font-weight:700;letter-spacing:.03em;}
.dc-title{font-size:15px;font-weight:600;line-height:1.35;}
.dc-hours{font-size:12px;color:var(--muted);margin-top:auto;}
.tracksummary{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:28px;}
.tracksummary .card{margin-bottom:0;padding:16px 18px;}
.tracksummary h3{margin:0 0 4px;font-size:14px;}
.tracksummary p{font-size:13px;color:var(--muted);margin:0;}
"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>2-Week AI Intensive — Syllabus</title>
<style>{BASE_CSS}{extra_css}</style>
</head>
<body>
<div class="topbar"><span class="brand">2-Week AI Intensive</span><span></span></div>
<div class="container">
  <div class="hero">
    <h1>2-Week AI Intensive</h1>
    <p>A full-time (6+ hrs/day), 14-day self-study sprint covering Deep Learning, Time Series
    Forecasting, and Full-Stack AI Development — building toward one deployed capstone project.
    Built for someone with existing ML basics who wants depth fast.</p>
  </div>

  <div class="legend">{legend}</div>

  <div class="tracksummary">
    <div class="card"><h3 style="color:{TRACKS['dl']['color']}">Deep Learning</h3><p>Days 1&ndash;6 &middot; foundations through architectures to a mini project</p></div>
    <div class="card"><h3 style="color:{TRACKS['ts']['color']}">Time Series</h3><p>Days 7&ndash;9 &middot; classical &rarr; ML/DL &rarr; foundation models</p></div>
    <div class="card"><h3 style="color:{TRACKS['fs']['color']}">Full-Stack AI</h3><p>Days 10&ndash;13 &middot; backend, RAG, frontend, deployment</p></div>
    <div class="card"><h3 style="color:{TRACKS['cap']['color']}">Capstone</h3><p>Day 14 &middot; ship one integrated deployed app</p></div>
  </div>

  <div class="grid">{''.join(cards)}</div>
</div>
</body>
</html>"""

# ---------------------------------------------------------------------------
# MODULE CONTENT
# ---------------------------------------------------------------------------
modules = []

# DAY 1 -----------------------------------------------------------------
modules.append({
"id":"day01","file":"day01_ml_refresher_setup.html","day":"1","track":"setup","hours":"4-6 hrs",
"title":"Core ML Refresher & Environment Setup",
"objectives":[
 "Refresh the ML concepts you'll lean on for the next 13 days: bias-variance, regularization, evaluation.",
 "Understand why/when deep learning earns its extra complexity over classical ML.",
 "Set up a working toolchain for DL, time series, and full-stack AI development.",
 "Create a repo structure you'll reuse for every exercise in this sprint.",
],
"lesson":[
 {"h":"ML in 30 minutes","p":[
   "You already know the basics, so treat this as a compression pass, not a first pass. <b>Bias-variance tradeoff</b>: high bias underfits (model too simple to capture the pattern), high variance overfits (model memorizes noise in training data and fails to generalize). Everything you do &mdash; regularization, more data, simpler models &mdash; is trading one against the other.",
   "<b>Train/val/test split</b> exists so you get an honest read on generalization: train to fit, validation to tune hyperparameters and pick the best model, test exactly once at the end to report a number you trust. <b>Cross-validation</b> (k-fold) is the same idea, repeated, when data is scarce.",
   "<b>Regularization</b> (L1/L2 penalties, dropout later in DL, early stopping) fights variance by discouraging the model from relying too heavily on any single feature or weight.",
   "<b>Metrics</b>: classification leans on precision/recall/F1 (especially with class imbalance) and AUC; regression leans on RMSE/MAE. Pick the metric that matches the cost of being wrong in your actual problem, not the one that's easiest to compute.",
 ]},
 {"h":"Why deep learning over classical ML","p":[
   "Classical ML (linear models, trees, gradient boosting) relies on you engineering good features. It plateaus when the raw signal is unstructured &mdash; pixels, raw audio, free text, long sequences &mdash; because hand-crafted features can't capture that complexity efficiently.",
   "Deep learning trades feature engineering for <b>representation learning</b>: stacked layers learn their own useful features directly from raw data, given enough data and compute. That's the whole pitch for the next 6 days.",
 ]},
 {"h":"Environment setup","p":[
   "Set up once, reuse for the whole sprint. Run these in a fresh virtual environment."
 ],"code":
"""# Python environment
python3 -m venv .venv && source .venv/bin/activate

# Deep learning
pip install torch torchvision torchaudio
pip install transformers datasets accelerate   # for Day 4-5 transfer learning

# Time series (Nixtla ecosystem)
pip install statsforecast mlforecast neuralforecast
pip install lightgbm pandas numpy matplotlib

# Full-stack backend
pip install fastapi uvicorn[standard] pydantic

# Frontend (run separately, needs Node.js installed)
npx create-next-app@latest ai-sprint-frontend --typescript --tailwind --app

# Optional: containerization for Day 13
# Install Docker Desktop separately if you don't have it
"""},
 {"h":"Repo structure for the sprint","p":[
   "Use one repo for everything so the Day 14 capstone can pull pieces from every prior day without hunting across folders."
 ],"code":
"""ai-sprint/
├── notebooks/        # Day 1-9 experiments (DL + time series)
├── data/             # datasets you download
├── models/           # saved checkpoints (.pt files, forecaster artifacts)
├── api/              # FastAPI backend (Day 10+)
├── frontend/         # Next.js app (Day 12+)
├── README.md         # running log of what you built each day
"""},
 {"h":"How to use Claude Code for the daily exercises","p":[
   "Each day's exercise is meant to be done hands-on in Claude Code, not just read. A good pattern: describe the exercise goal to Claude, ask it to enter Plan Mode first if the task touches multiple files, then implement together and ask Claude to explain any line you don't understand before moving on &mdash; the point of these two weeks is that you understand it, not just that it runs.",
 ]},
],
"exercise":{"intro":"Set up the sprint repo and verify every tool in your stack works before Day 2.","steps":[
 "Create the <code>ai-sprint/</code> folder structure shown above.",
 "Activate a virtualenv and install the Deep Learning + Time Series + FastAPI packages listed.",
 "Verify PyTorch: run <code>python -c \"import torch; print(torch.__version__, torch.cuda.is_available())\"</code>.",
 "Verify statsforecast: run a 3-line script that fits <code>AutoARIMA</code> on a toy series (e.g. <code>np.sin</code> + noise) and prints a forecast.",
 "Verify FastAPI: create a one-endpoint <code>hello world</code> app and confirm <code>/docs</code> loads in your browser.",
 "Scaffold the Next.js frontend with <code>create-next-app</code> and confirm the dev server runs.",
 "Start a <code>README.md</code> with a running log &mdash; add today's entry: what you set up, any install issues you hit and how you fixed them.",
]},
"quiz":[
 {"q":"A model gets 99% training accuracy but 60% validation accuracy. This is a symptom of:",
  "options":["High bias (underfitting)","High variance (overfitting)","A broken evaluation metric","Insufficient model capacity"],
  "correct":1,"explain":"Large train/val gap is the classic overfitting signature: the model memorized training data instead of learning generalizable patterns."},
 {"q":"Why do you need a separate test set in addition to a validation set?",
  "options":["Test sets train faster","The validation set gets implicitly 'used up' by tuning decisions, so it's no longer an unbiased estimate of generalization","You don't &mdash; validation is enough","Test sets are only needed for deep learning"],
  "correct":1,"explain":"Every time you pick a hyperparameter based on validation performance, you leak a little information from it into your model choices. The test set, touched exactly once, gives an honest final number."},
 {"q":"What is the main thing deep learning buys you over classical ML on the same tabular dataset with few features?",
  "options":["Usually nothing much &mdash; gradient boosting often wins on small tabular data","Always better accuracy","Faster training","No need for validation data"],
  "correct":0,"explain":"DL's edge is representation learning on unstructured, high-dimensional data (images, text, audio, long sequences). On small structured tabular data, gradient boosting (LightGBM/XGBoost) is frequently the stronger and cheaper choice."},
 {"q":"Regularization techniques like L2 penalty or dropout primarily address:",
  "options":["High bias","High variance","Slow training speed","Data leakage"],
  "correct":1,"explain":"Regularization constrains model flexibility so it relies less on noise-fitting, directly targeting variance/overfitting."},
],
"resources":[
 {"text":"PyTorch installation guide","url":"https://pytorch.org/get-started/locally/"},
 {"text":"Nixtla statsforecast docs","url":"https://nixtlaverse.nixtla.io/statsforecast/index.html"},
 {"text":"FastAPI official tutorial","url":"https://fastapi.tiangolo.com/tutorial/"},
]})

# DAY 2-3 -----------------------------------------------------------------
modules.append({
"id":"day0203","file":"day02_03_deep_learning_foundations.html","day":"2-3","track":"dl","hours":"6+ hrs/day",
"title":"Deep Learning Foundations",
"objectives":[
 "Understand how a single neuron becomes a network, and why nonlinearity is the whole point.",
 "Understand forward pass, loss functions, backpropagation, and gradient descent well enough to debug training.",
 "Know the practical defaults for optimizers and regularization in DL.",
 "Write and train a PyTorch model end to end from a dataset to a trained checkpoint.",
],
"lesson":[
 {"h":"From neuron to network","p":[
  "A single unit computes <code>y = activation(w&middot;x + b)</code>. Stack many of these in layers and you get a Multi-Layer Perceptron (MLP). Without a nonlinear <b>activation function</b> (ReLU, sigmoid, tanh), stacking layers is mathematically pointless &mdash; a composition of linear functions is still just linear. Nonlinearity is what lets networks approximate arbitrarily complex functions.",
  "<b>ReLU</b> (<code>max(0, x)</code>) is the default hidden-layer activation in 2026 &mdash; cheap, avoids vanishing gradients better than sigmoid/tanh. <b>Softmax</b> is used on the output layer for multi-class classification (turns logits into a probability distribution).",
 ]},
 {"h":"Loss functions","p":[
  "Loss functions turn 'wrongness' into a single differentiable number. Regression defaults to <b>MSE</b>. Classification defaults to <b>cross-entropy</b>, which pairs naturally with softmax outputs and penalizes confident wrong predictions heavily.",
 ]},
 {"h":"Backpropagation & gradient descent, intuitively","p":[
  "Forward pass computes a prediction and a loss. Backprop applies the chain rule backward through the computational graph to get the gradient of the loss with respect to every weight &mdash; i.e., 'how much would nudging this weight change the loss.' Gradient descent then nudges every weight a small step (the <b>learning rate</b>) in the direction that reduces loss. You rarely hand-derive this in practice &mdash; PyTorch's autograd does it &mdash; but understanding the shape of the process is what lets you debug a training run that isn't converging.",
 ]},
 {"h":"Optimizers","p":[
  "Plain SGD is simple but slow to converge and sensitive to learning rate. <b>SGD with momentum</b> smooths updates using a running average of past gradients. <b>Adam</b> adapts the learning rate per-parameter and is the practical default for most DL work &mdash; start there unless you have a specific reason not to.",
 ]},
 {"h":"Regularization for DL","p":[
  "<b>Dropout</b> randomly zeroes a fraction of activations during training, forcing redundancy so the network can't over-rely on any single path. <b>Weight decay</b> is L2 regularization applied inside the optimizer. <b>Batch normalization</b> stabilizes and speeds up training by normalizing layer inputs. <b>Early stopping</b> halts training when validation loss stops improving, regardless of what training loss is still doing.",
 ]},
 {"h":"The PyTorch training loop anatomy","p":[
  "Every PyTorch training script has the same skeleton: a <code>Dataset</code>/<code>DataLoader</code> to batch your data, a <code>forward()</code> pass, a loss computation, <code>loss.backward()</code> to compute gradients, <code>optimizer.step()</code> to apply them, and <code>optimizer.zero_grad()</code> to clear gradients before the next batch. Once this pattern is muscle memory, every new architecture is just swapping the model class."
 ],"code":
"""import torch, torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

model = nn.Sequential(
    nn.Linear(784, 256), nn.ReLU(), nn.Dropout(0.2),
    nn.Linear(256, 128), nn.ReLU(),
    nn.Linear(128, 10)
)
optimizer = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-4)
loss_fn = nn.CrossEntropyLoss()

for epoch in range(10):
    model.train()
    for xb, yb in train_loader:
        optimizer.zero_grad()
        logits = model(xb)
        loss = loss_fn(logits, yb)
        loss.backward()
        optimizer.step()

    model.eval()
    with torch.no_grad():
        val_acc = evaluate(model, val_loader)
    print(f"epoch {epoch}: val_acc={val_acc:.3f}")
"""},
],
"exercise":{"intro":"Build and train an MLP classifier end to end, then run controlled experiments on it.","steps":[
 "Load MNIST (or Fashion-MNIST) via <code>torchvision.datasets</code> and wrap it in a <code>DataLoader</code>.",
 "Build a 2-3 layer MLP with ReLU activations and a dropout layer, following the skeleton above.",
 "Train for ~10 epochs with Adam, tracking train loss and validation accuracy per epoch.",
 "Run 3 controlled variants: (a) remove dropout, (b) swap Adam for plain SGD, (c) 10x the learning rate. Record what happens to convergence in each case.",
 "Ask Claude Code to explain, in terms of what you just learned, why each variant behaved the way it did.",
]},
"quiz":[
 {"q":"Why can't you skip the activation function between layers?",
  "options":["It slows down training","Without it, stacked linear layers collapse into a single linear function, losing all expressive power","Activations are only needed on the output layer","It's only needed for classification, not regression"],
  "correct":1,"explain":"Composition of linear functions is still linear. Nonlinearity is what gives depth its power."},
 {"q":"What does <code>loss.backward()</code> actually compute?",
  "options":["The final predictions","The gradients of the loss w.r.t. every parameter, via the chain rule","A new forward pass","The validation accuracy"],
  "correct":1,"explain":"Backprop populates <code>.grad</code> on every parameter tensor; <code>optimizer.step()</code> then uses those gradients to update weights."},
 {"q":"Your training loss is decreasing steadily but validation accuracy has been flat (or worsening) for several epochs. What should you do?",
  "options":["Keep training longer, it'll fix itself","Increase model size","Stop training now (early stopping) and/or add regularization &mdash; you're overfitting","Increase the learning rate"],
  "correct":2,"explain":"A widening train/val gap mid-training is the textbook overfitting pattern; early stopping and regularization (dropout, weight decay) directly address it."},
 {"q":"What's the practical default optimizer to reach for first in DL work?",
  "options":["Plain SGD with no momentum","Adam","Random search","Newton's method"],
  "correct":1,"explain":"Adam's per-parameter adaptive learning rates make it a robust default; you can switch to tuned SGD+momentum later if you need the last bit of generalization performance."},
 {"q":"What does dropout do during training?",
  "options":["Deletes bad training examples","Randomly zeroes a fraction of activations each forward pass to prevent co-adaptation","Removes entire layers permanently","Reduces the learning rate over time"],
  "correct":1,"explain":"Dropout is a regularizer: by randomly disabling units, it forces the network to not depend too heavily on any single neuron, improving generalization."},
],
"resources":[
 {"text":"PyTorch 60-minute blitz","url":"https://pytorch.org/tutorials/beginner/deep_learning_60min_blitz.html"},
 {"text":"3Blue1Brown: Neural Networks series","url":"https://www.3blue1brown.com/topics/neural-networks"},
]})

# DAY 4-5 -----------------------------------------------------------------
modules.append({
"id":"day0405","file":"day04_05_deep_learning_architectures.html","day":"4-5","track":"dl","hours":"6+ hrs/day",
"title":"Deep Learning Architectures: CNNs, RNNs & Transformers",
"objectives":[
 "Understand the inductive bias each architecture encodes and when that bias helps.",
 "Understand attention well enough to explain why transformers displaced RNNs for most sequence tasks.",
 "Use transfer learning to fine-tune a pretrained model instead of training from scratch.",
],
"lesson":[
 {"h":"CNNs: built for spatial structure","p":[
  "A convolution slides a small learned filter across the input, so the same filter (e.g. an edge detector) is reused at every spatial location &mdash; far more parameter-efficient than a fully-connected layer for images. Pooling layers downsample, adding translation invariance and reducing compute. Stack conv+pool blocks and early layers learn edges/textures, later layers learn increasingly abstract shapes.",
 ],"code":
"""import torch.nn as nn
cnn = nn.Sequential(
    nn.Conv2d(3, 32, kernel_size=3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(32, 64, kernel_size=3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(),
    nn.Linear(64*8*8, 128), nn.ReLU(),
    nn.Linear(128, 10)
)"""},
 {"h":"RNNs/LSTMs/GRUs: built for sequences","p":[
  "A vanilla RNN passes a hidden state forward through time, so each step's output depends on everything before it &mdash; a natural fit for sequences (text, time series). But vanilla RNNs suffer from <b>vanishing gradients</b>: signal from many steps back shrinks to nothing during backprop, so they struggle with long-range dependencies. <b>LSTMs</b> and <b>GRUs</b> fix this with gating mechanisms that let the network learn what to keep, forget, and pass forward &mdash; directly relevant to Day 8-9's time series work.",
 ]},
 {"h":"Attention & Transformers","p":[
  "Self-attention lets every position in a sequence directly look at every other position and weigh how relevant each is, computed via <b>queries, keys, and values</b>: for each token, compare its query against every token's key to get attention weights, then take a weighted sum of values. Unlike RNNs, this has no sequential bottleneck &mdash; every position can be computed in parallel &mdash; and it captures long-range dependencies directly instead of degrading over distance. That combination (parallelizable + long-range) is why transformers displaced RNNs for most sequence modeling, including, as you'll see Day 8-9, time series.",
  "Because transformers have no inherent notion of order, they add <b>positional encodings</b> to inject position information. <b>Encoder</b> stacks build a representation of the whole input (used for understanding tasks); <b>decoder</b> stacks generate output token by token (used for generation).",
 ]},
 {"h":"Transfer learning: don't train from scratch","p":[
  "Pretrained models (ResNet for images, DistilBERT/BERT for text) already encode enormously useful general representations. <b>Fine-tuning</b> &mdash; loading the pretrained weights and continuing training on your smaller labeled dataset, usually with a lower learning rate &mdash; nearly always beats training from scratch when you have limited data, which is most real projects.",
 ],"code":
"""from transformers import AutoTokenizer, AutoModelForSequenceClassification, Trainer, TrainingArguments

tokenizer = AutoTokenizer.from_pretrained("distilbert-base-uncased")
model = AutoModelForSequenceClassification.from_pretrained("distilbert-base-uncased", num_labels=2)

def tokenize(batch):
    return tokenizer(batch["text"], truncation=True, padding=True)

train_ds = raw_train.map(tokenize, batched=True)

args = TrainingArguments(output_dir="out", num_train_epochs=3, per_device_train_batch_size=16,
                          eval_strategy="epoch", learning_rate=2e-5)
trainer = Trainer(model=model, args=args, train_dataset=train_ds, eval_dataset=val_ds)
trainer.train()"""},
],
"exercise":{"intro":"Build one CNN project and one transfer-learning project so you feel both ends of the spectrum: training small from scratch vs. fine-tuning a pretrained giant.","steps":[
 "Train the CNN above (or your own) on CIFAR-10 (or a subset) for a few epochs; report test accuracy.",
 "Pick a small text classification dataset (e.g. IMDB reviews subset) and fine-tune DistilBERT on it using the Hugging Face <code>Trainer</code>.",
 "Compare: how much less data/training time did the fine-tuned transformer need to reach a good accuracy, versus how long the CNN took from scratch?",
 "Write 3-4 sentences in your README on when you'd reach for a CNN, an RNN/LSTM, or a transformer for a new problem.",
]},
"quiz":[
 {"q":"Why are CNNs parameter-efficient for images compared to a fully-connected network?",
  "options":["They use fewer layers","The same learned filter is reused (shared weights) across every spatial location","They don't use activation functions","They only work on grayscale images"],
  "correct":1,"explain":"Weight sharing across spatial positions is the key inductive bias &mdash; a fully-connected layer would need a separate weight per pixel per unit."},
 {"q":"What problem do LSTM/GRU gates specifically solve compared to vanilla RNNs?",
  "options":["Overfitting","Vanishing gradients over long sequences","Too much parallelism","Class imbalance"],
  "correct":1,"explain":"Gating mechanisms let gradients flow more directly across time steps, mitigating the vanishing gradient problem that cripples long-range learning in vanilla RNNs."},
 {"q":"In self-attention, what do queries and keys together produce?",
  "options":["The final output directly","Attention weights showing how much each position should attend to every other position","A positional encoding","The loss function"],
  "correct":1,"explain":"Query-key similarity scores (after softmax) become attention weights, which are then used to weight the values."},
 {"q":"Why can transformers be trained faster (in wall-clock terms, given enough hardware) than RNNs on long sequences?",
  "options":["They have fewer parameters","Attention computation across positions can be parallelized, unlike an RNN's inherently sequential recurrence","They don't require backpropagation","They don't need GPUs"],
  "correct":1,"explain":"RNNs must process step t before step t+1; transformers compute all positions' attention simultaneously, which parallelizes well on modern hardware."},
 {"q":"When is fine-tuning a pretrained model preferable to training from scratch?",
  "options":["Never, from-scratch is always better","When you have limited labeled data &mdash; which is most real-world projects","Only for image tasks","Only when you have massive compute"],
  "correct":1,"explain":"Pretrained models already encode general-purpose representations; fine-tuning adapts them with far less data and compute than training from zero."},
],
"resources":[
 {"text":"The Illustrated Transformer (Jay Alammar)","url":"https://jalammar.github.io/illustrated-transformer/"},
 {"text":"Hugging Face Transformers course","url":"https://huggingface.co/learn/nlp-course"},
]})

# DAY 6 -----------------------------------------------------------------
modules.append({
"id":"day06","file":"day06_deep_learning_capstone.html","day":"6","track":"dl","hours":"6+ hrs",
"title":"Deep Learning Mini-Capstone",
"objectives":[
 "Build one deep learning project fully end to end, independently, tying together Days 2-5.",
 "Practice the project structure and debugging habits you'll reuse for the rest of the sprint.",
],
"lesson":[
 {"h":"What 'end to end' means","p":[
  "Not just a training loop &mdash; a real project has: a data pipeline (load, clean, split), a model definition, a training script with validation tracking, checkpointing (save the best model, not just the last), an evaluation report, and a short written summary of what worked and what didn't.",
 ]},
 {"h":"A debugging checklist for when training misbehaves","p":[
  "Loss is <code>NaN</code>: learning rate too high, or unhandled division/log(0) somewhere &mdash; lower the LR first. Loss not decreasing at all: check the loss function matches the task (e.g. using MSE for a classification problem), check labels aren't shuffled independently from inputs, check gradients aren't literally zero (dead ReLUs, wrong optimizer target). Train accuracy high, val accuracy low: overfitting &mdash; add dropout/weight decay, reduce model size, or get more data/augmentation. Both train and val accuracy low and flat: underfitting &mdash; increase model capacity or train longer.",
 ]},
],
"exercise":{"intro":"Choose one track and build it fully independently &mdash; treat this like a mini take-home project.","steps":[
 "Option A (vision): build an image classifier on a dataset you haven't used yet (e.g. a Kaggle image dataset) using either a CNN from scratch or a fine-tuned pretrained backbone.",
 "Option B (text): build a text classifier or sentiment model on a dataset of your choice, fine-tuning a small pretrained transformer.",
 "Include: train/val split, training loop with per-epoch validation metric logging, checkpoint saving of the best model, and a final held-out test evaluation.",
 "Write a short <code>REPORT.md</code>: dataset, architecture, final metrics, one thing that didn't work at first and how you fixed it.",
 "Save the trained model checkpoint into <code>models/</code> &mdash; you'll optionally reuse this pattern when you build the FastAPI serving layer on Day 10.",
]},
"quiz":[
 {"q":"You should save a checkpoint of the model with:",
  "options":["The lowest training loss","The best validation metric seen so far, not just the final epoch","The most recent epoch, always","The largest file size"],
  "correct":1,"explain":"The final epoch isn't necessarily the best-generalizing one; tracking and saving the best validation checkpoint avoids shipping an overfit late-stage model."},
 {"q":"Training loss is exactly 'NaN' after a few batches. First thing to try:",
  "options":["Add more layers","Lower the learning rate","Train for more epochs","Switch to a different dataset"],
  "correct":1,"explain":"NaN losses are very commonly caused by an unstably high learning rate (or an unhandled numerical edge case); lowering the LR is the fastest first check."},
 {"q":"Both train and validation accuracy are low and roughly equal after training. This suggests:",
  "options":["Overfitting","Underfitting &mdash; increase capacity or train longer","Perfect fit, nothing to do","A data leakage bug"],
  "correct":1,"explain":"Similar (and both poor) train/val performance points to the model not having learned the pattern well yet &mdash; underfitting, not the train/val gap that characterizes overfitting."},
],
"resources":[]})

# DAY 7 -----------------------------------------------------------------
modules.append({
"id":"day07","file":"day07_time_series_foundations.html","day":"7","track":"ts","hours":"6+ hrs",
"title":"Time Series Foundations: Decomposition, Stationarity, Classical Models",
"objectives":[
 "Break a time series into trend, seasonality, and residual components.",
 "Understand stationarity and why it matters for classical forecasting models.",
 "Fit ARIMA/ETS models via Nixtla's statsforecast and evaluate them correctly.",
],
"lesson":[
 {"h":"Anatomy of a time series","p":[
  "Most series decompose into <b>trend</b> (long-run direction), <b>seasonality</b> (repeating pattern at a fixed period &mdash; daily, weekly, yearly), and <b>residual/noise</b> (what's left). <b>Additive</b> decomposition assumes components add together (seasonal swing is roughly constant in absolute size); <b>multiplicative</b> assumes they multiply (seasonal swing grows proportionally with the trend, common in retail/economic data).",
 ]},
 {"h":"Stationarity","p":[
  "A stationary series has statistical properties (mean, variance, autocorrelation) that don't change over time. Most classical models (ARIMA) assume stationarity. Test with the <b>Augmented Dickey-Fuller (ADF)</b> test; if the series isn't stationary, <b>differencing</b> (subtracting each value from the previous one, possibly more than once) often makes it so.",
 ]},
 {"h":"Classical models","p":[
  "<b>ARIMA(p,d,q)</b>: AutoRegressive (uses p past values) + Integrated (d differences for stationarity) + Moving Average (q past forecast errors). <b>SARIMA</b> adds seasonal terms. <b>ETS</b> (Error-Trend-Seasonal / exponential smoothing) weights recent observations more heavily and explicitly models trend/seasonality components. Both remain strong, fast baselines &mdash; don't skip them even when you're excited about deep learning.",
 ]},
 {"h":"Nixtla's statsforecast: fast classical baselines","p":[
  "Nixtla's ecosystem is the practitioner standard in 2026 for time series: <code>statsforecast</code> for classical stats models (highly optimized, 100-1000x faster than older implementations), <code>mlforecast</code> for gradient-boosted global models, <code>neuralforecast</code> for deep learning forecasters &mdash; all sharing a consistent API, which is exactly the progression Days 7-9 follow.",
 ],"code":
"""from statsforecast import StatsForecast
from statsforecast.models import AutoARIMA, AutoETS
import pandas as pd

# Nixtla format: columns unique_id, ds (datestamp), y (value)
df = pd.read_csv("sales.csv")

sf = StatsForecast(models=[AutoARIMA(season_length=7), AutoETS(season_length=7)], freq="D")
sf.fit(df)
forecast = sf.predict(h=14)  # forecast 14 steps ahead
print(forecast.head())"""},
 {"h":"Evaluating forecasts correctly","p":[
  "Never shuffle time series data for a train/test split &mdash; always split by time, training on the past and testing on the future. <b>Backtesting</b> (rolling-origin evaluation) repeats this across multiple time windows for a more robust estimate than one split. Key metrics: <b>MAE/RMSE</b> (scale-dependent), <b>MAPE/sMAPE</b> (percentage-based, but MAPE breaks near zero values), <b>MASE</b> (scaled against a naive baseline &mdash; usually the most reliable single metric for comparing across series).",
 ]},
],
"exercise":{"intro":"Get a real dataset end to end through decomposition and a classical forecast.","steps":[
 "Download a public time series dataset with clear seasonality (e.g. retail sales, energy demand, or air passengers).",
 "Decompose it (trend/seasonal/residual) and plot each component; note additive vs multiplicative.",
 "Run an ADF test; difference the series if needed and re-test.",
 "Fit <code>AutoARIMA</code> and <code>AutoETS</code> via <code>statsforecast</code>, forecast a held-out period, and compute MASE for each.",
 "Note which model won and take a guess at why, based on what you saw in the decomposition.",
]},
"quiz":[
 {"q":"In a retail sales series where holiday spikes get proportionally larger as overall sales grow, you'd model the seasonality as:",
  "options":["Additive","Multiplicative","Neither, seasonality is constant","Stationary"],
  "correct":1,"explain":"When seasonal swings scale with the trend level, multiplicative decomposition fits better than additive."},
 {"q":"Why does ARIMA require (or benefit from) a stationary series?",
  "options":["It doesn't, ARIMA works on any series","Its autoregressive/moving-average structure assumes stable statistical properties over time; the 'I' (differencing) step exists specifically to induce stationarity","Stationarity only matters for deep learning","It's a legal requirement in forecasting competitions"],
  "correct":1,"explain":"The 'I' in ARIMA is literally there to difference a non-stationary series into a stationary one before applying the AR/MA structure."},
 {"q":"Why should you never randomly shuffle rows before a train/test split for time series?",
  "options":["Shuffling is fine and commonly done","It would let the model 'see the future' during training, leaking information and producing misleadingly good test scores","It makes the CSV file larger","Shuffling only matters for classification tasks"],
  "correct":1,"explain":"Random shuffling breaks temporal order, letting future information leak into training &mdash; always split chronologically for time series."},
 {"q":"Which metric is scaled against a naive baseline, making it more comparable across series with different scales?",
  "options":["RMSE","MAPE","MASE","Accuracy"],
  "correct":2,"explain":"MASE (Mean Absolute Scaled Error) divides your model's error by a naive forecast's error, giving a scale-free, cross-series-comparable number."},
 {"q":"What does the ADF test help you decide?",
  "options":["Which neural network architecture to use","Whether a series is stationary, and therefore whether/how much to difference it","The optimal forecast horizon","Whether to use additive or multiplicative seasonality"],
  "correct":1,"explain":"The Augmented Dickey-Fuller test checks for a unit root (non-stationarity); a low p-value suggests the series is already stationary."},
],
"resources":[
 {"text":"Forecasting: Principles and Practice (free textbook)","url":"https://otexts.com/fpp3/"},
 {"text":"Nixtla statsforecast GitHub","url":"https://github.com/Nixtla/statsforecast"},
]})

# DAY 8 -----------------------------------------------------------------
modules.append({
"id":"day08","file":"day08_time_series_ml_dl.html","day":"8","track":"ts","hours":"6+ hrs",
"title":"ML & Deep Learning Approaches to Forecasting",
"objectives":[
 "Engineer features that let gradient-boosted trees forecast time series well.",
 "Understand global (cross-series) models versus per-series local models.",
 "Train deep learning forecasters (N-BEATS, TFT, PatchTST) via Nixtla's neuralforecast.",
],
"lesson":[
 {"h":"Feature engineering for forecasting","p":[
  "Turn the sequence problem into a supervised tabular problem: <b>lag features</b> (value N steps ago), <b>rolling statistics</b> (rolling mean/std over a window), and <b>calendar features</b> (day of week, month, is-holiday). This unlocks the entire classical ML toolbox, especially gradient boosting.",
 ]},
 {"h":"Global vs. local models","p":[
  "A <b>local</b> model (like Day 7's ARIMA) fits one model per series. A <b>global</b> model trains a single model across many related series at once (e.g. sales for every store), letting it borrow statistical strength across series &mdash; usually a big win when you have many similar series, even if each individual series has limited history.",
 ],"code":
"""from mlforecast import MLForecast
from lightgbm import LGBMRegressor

mlf = MLForecast(
    models=[LGBMRegressor()],
    freq="D",
    lags=[1, 7, 14],
    lag_transforms={1: [(lambda x: x.rolling(7).mean())]},
    date_features=["dayofweek", "month"],
)
mlf.fit(df)  # df has many series, one global model trained across all
forecast = mlf.predict(h=14)"""},
 {"h":"Deep learning forecasters","p":[
  "<b>N-BEATS</b>: a pure deep learning architecture using stacked fully-connected blocks with backward/forward residual links, decomposing the series into interpretable trend and seasonality basis functions &mdash; strong accuracy without needing external features. <b>Temporal Fusion Transformer (TFT)</b>: attention-based, explicitly designed to combine static metadata, known future inputs (like a planned promotion), and past observed values &mdash; the model of choice when you have rich covariates. <b>PatchTST</b>: applies transformer patching (borrowed from vision transformers) to long time series, treating sub-sequences as 'patches' &mdash; strong for long-horizon forecasting.",
 ],"code":
"""from neuralforecast import NeuralForecast
from neuralforecast.models import NBEATS, TFT

nf = NeuralForecast(
    models=[NBEATS(input_size=28, h=14), TFT(input_size=28, h=14)],
    freq="D",
)
nf.fit(df)
forecast = nf.predict()"""},
],
"exercise":{"intro":"Run a head-to-head comparison of three forecasting philosophies on the same dataset.","steps":[
 "Reuse the dataset from Day 7. Build lag/rolling/calendar features and fit an <code>mlforecast</code> + LightGBM global model.",
 "Fit an N-BEATS model via <code>neuralforecast</code> on the same data.",
 "Build a comparison table: AutoARIMA (Day 7) vs. LightGBM vs. N-BEATS, all evaluated with MASE on the same held-out window.",
 "Note training time and data requirements for each &mdash; which was fastest to get working, which needed the most data to be competitive?",
]},
"quiz":[
 {"q":"What does a 'global' forecasting model do differently from a 'local' one like per-series ARIMA?",
  "options":["It only forecasts one step ahead","It trains a single shared model across many related series, borrowing statistical strength between them","It ignores seasonality entirely","It requires no historical data"],
  "correct":1,"explain":"Global models pool information across series, which helps especially when individual series are short or sparse."},
 {"q":"Which deep learning forecaster is specifically designed to incorporate known future inputs (like a scheduled promotion) alongside past values?",
  "options":["N-BEATS","Temporal Fusion Transformer (TFT)","AutoARIMA","AutoETS"],
  "correct":1,"explain":"TFT was explicitly designed to combine static metadata, known future covariates, and observed history via attention."},
 {"q":"To forecast with gradient boosting, you need to first:",
  "options":["Convert the sequence into a supervised tabular problem via lag/rolling/calendar features","Train a transformer first as a preprocessing step","Ensure the series is exactly stationary","Discard all seasonal information"],
  "correct":0,"explain":"Tree-based models don't natively understand sequence order &mdash; lag and rolling features are what expose temporal structure to them."},
 {"q":"N-BEATS decomposes its forecast into which two interpretable components, by design?",
  "options":["Precision and recall","Trend and seasonality basis functions","Encoder and decoder","Query and key"],
  "correct":1,"explain":"N-BEATS uses stacked blocks with backward/forward residual connections designed to produce interpretable trend and seasonality outputs."},
],
"resources":[
 {"text":"Nixtla neuralforecast docs","url":"https://nixtlaverse.nixtla.io/neuralforecast/index.html"},
 {"text":"N-BEATS paper","url":"https://arxiv.org/abs/1905.10437"},
]})

# DAY 9 -----------------------------------------------------------------
modules.append({
"id":"day09","file":"day09_time_series_foundation_models.html","day":"9","track":"ts","hours":"6+ hrs",
"title":"Foundation Models & Zero-Shot Forecasting",
"objectives":[
 "Understand what a time series foundation model is and why zero-shot forecasting is now viable.",
 "Know the current landscape: TimesFM, Chronos, Moirai, Lag-Llama, TimeGPT.",
 "Judge when a foundation model beats training your own, and when it doesn't.",
],
"lesson":[
 {"h":"What 'foundation model' means for time series","p":[
  "Just as LLMs are pretrained on huge amounts of text, time series foundation models are pretrained on massive, heterogeneous collections of series across many domains, then applied to a new series with little or no additional training &mdash; <b>zero-shot</b> or <b>few-shot</b> forecasting. This is a genuinely new capability: previously, every new series needed its own trained model.",
 ]},
 {"h":"The 2026 landscape","p":[
  "<b>TimesFM</b> (Google Research) and <b>Chronos</b> (AWS Labs) are open-weight foundation models you can run yourself via Hugging Face. <b>Moirai</b> (Salesforce) targets universal, any-frequency forecasting. <b>Lag-Llama</b> applies a LLaMA-style transformer to time series. <b>TimeGPT</b> (Nixtla) is a hosted API-based foundation model, with newer TimeGPT-2 variants aimed at enterprise-grade accuracy. None of these replace Day 7-8's methods outright &mdash; they're a new tool in the same toolbox.",
 ]},
 {"h":"When to reach for a foundation model","p":[
  "Great for: <b>cold-start</b> problems (a brand-new series with little history), fast baselines before investing in a custom model, and series where retraining a model per-series would be too costly. Weaker for: series with unusual, domain-specific dynamics not well represented in pretraining data, or when you need every last bit of accuracy and have enough data/time to train a bespoke model (Day 7-8's methods, properly tuned, often still win on accuracy for well-understood domains).",
 ]},
 {"h":"Practical usage","p":[
  "Zero-shot inference is often just: load the pretrained model, feed your series' recent history, get a forecast &mdash; no training loop at all."
 ],"code":
"""# Chronos (open weights, via Hugging Face)
from chronos import ChronosPipeline
import torch

pipeline = ChronosPipeline.from_pretrained("amazon/chronos-t5-small", torch_dtype=torch.bfloat16)
context = torch.tensor(your_series_recent_values)
forecast = pipeline.predict(context, prediction_length=14)  # zero-shot, no training

# TimeGPT (Nixtla hosted API)
from nixtla import NixtlaClient
nixtla_client = NixtlaClient(api_key="YOUR_KEY")
fcst = nixtla_client.forecast(df=df, h=14, freq="D")"""},
],
"exercise":{"intro":"Add a zero-shot baseline to your Day 7-8 comparison table and reflect on the tradeoffs.","steps":[
 "Run Chronos (or TimeGPT if you have API access) zero-shot on the same held-out window from Day 7-8.",
 "Add it to your comparison table: AutoARIMA vs. LightGBM vs. N-BEATS vs. zero-shot foundation model, all scored with MASE.",
 "Time how long each approach took from 'raw data' to 'forecast' &mdash; the foundation model's setup time is usually dramatically shorter.",
 "Write 3-4 sentences: for a brand-new series arriving tomorrow with only 2 weeks of history, which approach would you reach for first, and why?",
]},
"quiz":[
 {"q":"What capability do time series foundation models newly unlock compared to Day 7-8's approaches?",
  "options":["Higher accuracy in all cases, guaranteed","Zero-shot or few-shot forecasting on a brand-new series without training a model on it first","The ability to forecast without any historical data at all","Automatic feature engineering for LightGBM"],
  "correct":1,"explain":"The key new capability is skipping per-series training entirely via pretraining on massive, diverse series collections."},
 {"q":"A foundation model is most likely to be the wrong choice when:",
  "options":["You have a brand-new series with almost no history","You need maximum possible accuracy on a well-understood domain and have time/data to train a bespoke model","You want a fast baseline","You want to avoid training a model per series"],
  "correct":1,"explain":"Bespoke, well-tuned models (classical or trained DL/ML) often still edge out zero-shot foundation models when you have the data and time to build them properly."},
 {"q":"Which of these is a hosted API-based time series foundation model rather than an open-weights model you run yourself?",
  "options":["Chronos","TimesFM","TimeGPT (Nixtla)","Moirai"],
  "correct":2,"explain":"TimeGPT is offered as a hosted API by Nixtla; Chronos, TimesFM, and Moirai ship open weights you can run locally via Hugging Face."},
],
"resources":[
 {"text":"Chronos (Amazon) on Hugging Face","url":"https://huggingface.co/amazon/chronos-t5-small"},
 {"text":"Nixtla TimeGPT overview","url":"https://www.nixtla.io/"},
]})

# DAY 10 -----------------------------------------------------------------
modules.append({
"id":"day10","file":"day10_fullstack_backend.html","day":"10","track":"fs","hours":"6+ hrs",
"title":"Backend Fundamentals: FastAPI & Model Serving",
"objectives":[
 "Understand why FastAPI is the default Python backend choice for AI apps in 2026.",
 "Build request/response validation with Pydantic.",
 "Serve a trained model (from Day 6 or Day 8-9) behind a prediction endpoint.",
],
"lesson":[
 {"h":"Why FastAPI","p":[
  "FastAPI gives you async support (handle many concurrent requests without blocking), automatic interactive docs (Swagger UI at <code>/docs</code>, generated from your type hints), and Pydantic-based request/response validation &mdash; you define a schema once and get validation, serialization, and documentation for free.",
 ]},
 {"h":"Building endpoints","p":[
  "Define request/response shapes as Pydantic models; FastAPI validates incoming JSON against them automatically and returns a clear 422 error if it doesn't match &mdash; you don't hand-write validation logic.",
 ],"code":
"""from fastapi import FastAPI
from pydantic import BaseModel
import torch

app = FastAPI()
model = torch.load("models/best_model.pt")
model.eval()

class PredictRequest(BaseModel):
    features: list[float]

class PredictResponse(BaseModel):
    prediction: float
    confidence: float

@app.post("/predict", response_model=PredictResponse)
async def predict(req: PredictRequest):
    x = torch.tensor(req.features).unsqueeze(0)
    with torch.no_grad():
        logits = model(x)
        prob = torch.softmax(logits, dim=-1)
    return PredictResponse(prediction=prob.argmax().item(), confidence=prob.max().item())"""},
 {"h":"Loading models efficiently","p":[
  "Load the model once at startup (module-level or via a FastAPI <code>lifespan</code>/startup event), never inside the request handler &mdash; reloading a model per-request is a common and costly mistake.",
 ]},
 {"h":"Concurrency basics","p":[
  "<code>async def</code> endpoints let FastAPI handle other requests while one is waiting on I/O (e.g. a database call or an external API request). Pure CPU-bound work (like a forward pass on CPU) doesn't benefit from <code>async</code> by itself &mdash; for real concurrency under CPU-bound load you'd run multiple worker processes (e.g. via <code>uvicorn --workers</code>) or offload heavy work to a background task/queue.",
 ]},
],
"exercise":{"intro":"Wrap a model you already trained in a FastAPI service.","steps":[
 "Load one of your Day 6, 8, or 9 trained models (or a simple sklearn model if that's easier) at app startup.",
 "Define Pydantic request/response models matching its actual inputs/outputs.",
 "Implement a <code>/predict</code> endpoint and test it via the auto-generated <code>/docs</code> page.",
 "Add a <code>/health</code> endpoint that returns <code>{'status': 'ok'}</code> &mdash; you'll want this for Day 13's deployment step.",
 "Test error handling: send malformed input and confirm you get a clear validation error, not a raw stack trace.",
]},
"quiz":[
 {"q":"Where should you load your ML model in a FastAPI app?",
  "options":["Inside every request handler, for freshness","Once at startup, reused across requests","Never &mdash; load it client-side instead","Inside the Pydantic model definition"],
  "correct":1,"explain":"Loading per-request is slow and wasteful; load once at startup and reuse the in-memory model across all requests."},
 {"q":"What does defining a Pydantic <code>BaseModel</code> for your request body give you automatically?",
  "options":["Nothing extra, it's just documentation","Input validation, serialization, and inclusion in the auto-generated OpenAPI docs","A trained ML model","A database connection"],
  "correct":1,"explain":"FastAPI uses the Pydantic schema to validate incoming requests, serialize responses, and generate interactive docs &mdash; all from one type-hinted class."},
 {"q":"Does marking an endpoint <code>async def</code> automatically make a CPU-bound model's forward pass faster?",
  "options":["Yes, always","Not by itself &mdash; async helps with I/O-bound waiting; CPU-bound work needs multiple workers/processes or offloading to see concurrency benefits","Only for GET requests","Only if you use Pydantic"],
  "correct":1,"explain":"Async concurrency shines when you're waiting on I/O (DB, network); pure CPU work still blocks the event loop unless handled with multiple worker processes or a task queue."},
],
"resources":[
 {"text":"FastAPI official docs","url":"https://fastapi.tiangolo.com/"},
]})

# DAY 11 -----------------------------------------------------------------
modules.append({
"id":"day11","file":"day11_fullstack_llm_rag.html","day":"11","track":"fs","hours":"6+ hrs",
"title":"LLM Integration & RAG Basics",
"objectives":[
 "Understand the multi-provider gateway pattern for calling LLM APIs.",
 "Understand embeddings, vector stores, and the RAG (retrieval-augmented generation) pipeline.",
 "Build a minimal RAG endpoint on top of your Day 10 FastAPI service.",
],
"lesson":[
 {"h":"LLM provider strategy","p":[
  "The 2026 default for production apps is a <b>multi-provider gateway</b>: a thin abstraction layer so your app isn't hardcoded to one LLM vendor &mdash; useful for cost control, fallback if one provider has an outage, and swapping models without rewriting application code. For an MVP, building this gateway is roughly a one-day engineering cost, not a major project.",
 ]},
 {"h":"Orchestration layers: LangChain / LlamaIndex","p":[
  "These libraries add reusable pieces on top of raw API calls: prompt templates, chaining multiple LLM calls together, memory/conversation state, agent loops with tool use, and &mdash; most relevant here &mdash; retrieval integrations with vector databases. You don't strictly need them for a simple RAG pipeline (you can call the embedding and completion APIs directly), but they save real time as your pipeline grows.",
 ]},
 {"h":"RAG basics","p":[
  "RAG in four steps: (1) split your documents into chunks, (2) embed each chunk into a vector, (3) at query time, embed the user's question and retrieve the top-k most similar chunks, (4) stuff those chunks into the prompt as context before asking the LLM to answer. This lets an LLM answer questions about content it was never trained on, grounded in your actual documents instead of its parametric memory.",
 ]},
 {"h":"Vector store choice","p":[
  "The 2026 default is <b>pgvector</b> if you're already using Postgres &mdash; one fewer service to run. Dedicated vector databases (Pinecone, Qdrant) make sense once you're operating at real scale or need specialized indexing features.",
 ],"code":
"""from openai import OpenAI  # or your provider of choice via a gateway
client = OpenAI()

def embed(text: str) -> list[float]:
    return client.embeddings.create(model="text-embedding-3-small", input=text).data[0].embedding

def retrieve(query: str, chunks: list[str], chunk_vectors: list[list[float]], k=3):
    import numpy as np
    q_vec = np.array(embed(query))
    sims = [np.dot(q_vec, np.array(v)) for v in chunk_vectors]
    top_k = np.argsort(sims)[-k:][::-1]
    return [chunks[i] for i in top_k]

@app.post("/ask")
async def ask(question: str):
    context_chunks = retrieve(question, project_chunks, project_vectors)
    prompt = f"Context:\\n{chr(10).join(context_chunks)}\\n\\nQuestion: {question}\\nAnswer using only the context above."
    response = client.chat.completions.create(model="gpt-4o-mini", messages=[{"role":"user","content":prompt}])
    return {"answer": response.choices[0].message.content}"""},
],
"exercise":{"intro":"Add a minimal RAG endpoint to your FastAPI service from Day 10.","steps":[
 "Take your project's own documentation (README, REPORT.md files from earlier days) as the document set.",
 "Chunk the text (simple paragraph or fixed-length splitting is fine) and embed each chunk.",
 "Implement a retrieval function that returns the top-k most similar chunks to a query, using cosine similarity.",
 "Add a <code>/ask</code> endpoint that retrieves relevant chunks and asks an LLM to answer using only that context.",
 "Test it: ask a question whose answer is only in your docs and confirm the model answers correctly and doesn't hallucinate when you ask something the docs don't cover.",
]},
"quiz":[
 {"q":"Why use a multi-provider gateway instead of calling one LLM vendor's SDK directly everywhere in your code?",
  "options":["It's required by law","It gives you cost control, fallback options, and the ability to swap models without rewriting application code","It makes responses faster","It removes the need for API keys"],
  "correct":1,"explain":"Abstracting the provider behind a gateway is cheap up front and pays off in flexibility &mdash; vendor outages, pricing changes, and model upgrades don't require rewriting your app."},
 {"q":"What is the core problem RAG solves?",
  "options":["Making LLMs faster","Letting an LLM answer grounded in content it wasn't trained on, by retrieving and injecting relevant context at query time","Reducing the cost of embeddings","Training a model from scratch"],
  "correct":1,"explain":"RAG grounds generation in retrieved external documents instead of relying solely on the model's parametric (training-time) knowledge."},
 {"q":"What's the 2026 default vector store choice if you're already running Postgres?",
  "options":["A brand-new dedicated vector database, always","pgvector, since it avoids running an extra service","Storing vectors as plain text files","SQLite"],
  "correct":1,"explain":"pgvector lets you keep vectors in the database you already operate, and is the practical default until you hit real scale."},
],
"resources":[
 {"text":"pgvector GitHub","url":"https://github.com/pgvector/pgvector"},
 {"text":"LangChain RAG concepts","url":"https://python.langchain.com/docs/concepts/rag/"},
]})

# DAY 12 -----------------------------------------------------------------
modules.append({
"id":"day12","file":"day12_fullstack_frontend.html","day":"12","track":"fs","hours":"6+ hrs",
"title":"Frontend: React/Next.js Connecting to Your API",
"objectives":[
 "Build a Next.js page that fetches from your FastAPI backend.",
 "Handle loading/error states properly.",
 "Render forecast/prediction results as an interactive chart.",
],
"lesson":[
 {"h":"Why Next.js leads for AI frontends in 2026","p":[
  "Next.js (React-based) remains the default frontend choice for AI applications: server + client rendering in one framework, a huge component ecosystem, and first-class deployment support on Vercel. You scaffolded it already on Day 1.",
 ]},
 {"h":"Fetching from your backend","p":[
  "Client components fetch data with the standard <code>fetch</code> API (or a small wrapper), and must explicitly manage three states: loading, error, and success &mdash; skipping any of the three is how you get a frontend that silently hangs or shows nothing when something goes wrong.",
 ],"code":
"""'use client';
import { useState } from 'react';

export default function ForecastPanel() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function runForecast(features) {
    setLoading(true); setError(null);
    try {
      const res = await fetch('http://localhost:8000/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features }),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      setResult(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {loading && <p>Loading...</p>}
      {error && <p style={{color:'red'}}>{error}</p>}
      {result && <p>Prediction: {result.prediction}</p>}
    </div>
  );
}"""},
 {"h":"Charting results","p":[
  "For forecast charts, a lightweight library (Chart.js or Recharts) plotting actual-vs-forecast lines is usually enough &mdash; you don't need custom D3 for this project.",
 ]},
 {"h":"CORS","p":[
  "By default, browsers block your frontend (e.g. <code>localhost:3000</code>) from calling your backend (<code>localhost:8000</code>) due to same-origin policy. Add FastAPI's <code>CORSMiddleware</code> to explicitly allow your frontend's origin during development.",
 ],"code":
"""from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_methods=["*"], allow_headers=["*"])"""},
 {"h":"Streaming LLM responses","p":[
  "For the Day 11 <code>/ask</code> endpoint, a better UX than waiting for the full response is streaming tokens as they're generated, using server-sent events or a streaming <code>fetch</code> response &mdash; worth trying if you have time, but not required to complete the exercise.",
 ]},
],
"exercise":{"intro":"Build a dashboard page that exercises your full backend from Days 10-11.","steps":[
 "Add <code>CORSMiddleware</code> to your FastAPI app allowing your Next.js dev server's origin.",
 "Build a page with a simple form/input, a loading state, an error state, and a results display, following the pattern above.",
 "Wire it to your <code>/predict</code> endpoint and render the result; add a chart if your data is a forecast (actual history + forecasted values as two lines).",
 "Add a second small panel wired to your Day 11 <code>/ask</code> endpoint for asking questions about the project.",
 "Manually break something (stop the backend) and confirm your error state displays sensibly instead of an unhandled crash.",
]},
"quiz":[
 {"q":"What are the three states every data-fetching component should explicitly handle?",
  "options":["Red, green, blue","Loading, error, success","Mount, update, unmount","Development, staging, production"],
  "correct":1,"explain":"Skipping any of loading/error/success is the most common source of a frontend that appears broken or hangs silently."},
 {"q":"Why does calling your FastAPI backend from your Next.js dev server fail by default?",
  "options":["FastAPI doesn't support JSON","The browser's same-origin policy (CORS) blocks cross-origin requests unless the backend explicitly allows it","Next.js can't make fetch requests","You need a VPN"],
  "correct":1,"explain":"Different ports count as different origins to the browser; FastAPI's CORSMiddleware must explicitly allow the frontend's origin."},
],
"resources":[
 {"text":"Next.js data fetching docs","url":"https://nextjs.org/docs/app/building-your-application/data-fetching"},
 {"text":"FastAPI CORS docs","url":"https://fastapi.tiangolo.com/tutorial/cors/"},
]})

# DAY 13 -----------------------------------------------------------------
modules.append({
"id":"day13","file":"day13_fullstack_deployment.html","day":"13","track":"fs","hours":"6+ hrs",
"title":"Deployment & Observability",
"objectives":[
 "Ship your backend and frontend to the public internet.",
 "Add basic observability so you'd know if something broke in production.",
 "Understand when auth actually becomes necessary.",
],
"lesson":[
 {"h":"2026 default hosting choices","p":[
  "Frontend: <b>Vercel</b> (built for Next.js specifically, zero-config deploys from a git push). Backend: <b>Fly.io</b>, <b>Render</b>, or <b>Modal</b> for Python APIs, especially ones with GPU/ML workloads. <b>Docker</b> is worth knowing regardless of host &mdash; it's the portable packaging format that works everywhere if you outgrow a specific platform.",
 ],"code":
"""# api/Dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]"""},
 {"h":"Environment variables & secrets","p":[
  "Never hardcode API keys in source code. Use a <code>.env</code> file locally (excluded via <code>.gitignore</code>) and your hosting platform's secret manager in production (Vercel/Fly/Render all have one built in).",
 ]},
 {"h":"Observability","p":[
  "At minimum: structured logging (log requests, errors, and latency as structured JSON, not print statements). For LLM-specific calls, track latency, token usage, and cost per call &mdash; tools like <b>LangSmith</b> or <b>Helicone</b> give you this out of the box with minimal integration. <b>OpenTelemetry</b> is the vendor-neutral standard if you want traces across your whole stack, not just LLM calls.",
 ]},
 {"h":"Auth: when you actually need it","p":[
  "For a personal project or demo, you probably don't need auth yet. Once real users and real data are involved, reach for a managed auth provider (<b>Clerk</b>, <b>Auth.js</b>) rather than hand-rolling session/password management &mdash; auth bugs are security bugs.",
 ]},
 {"h":"A minimal CI check","p":[
  "Even a one-job GitHub Actions workflow that runs your tests on every push catches regressions before they reach production.",
 ],"code":
"""# .github/workflows/ci.yml
name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.11' }
      - run: pip install -r requirements.txt
      - run: pytest"""},
],
"exercise":{"intro":"Deploy the full stack you've built and confirm it works from a public URL.","steps":[
 "Write a Dockerfile for your FastAPI backend (or use your host's native Python buildpack if simpler) and deploy it to Fly.io or Render's free tier.",
 "Move any API keys out of source code into environment variables / your host's secret manager.",
 "Deploy your Next.js frontend to Vercel, pointing it at your deployed backend's URL.",
 "Add basic structured logging to at least your <code>/predict</code> and <code>/ask</code> endpoints (request received, response time, errors).",
 "Verify end to end from the public frontend URL, not localhost.",
]},
"quiz":[
 {"q":"Where should production API keys live?",
  "options":["Hardcoded in the source file for simplicity","In environment variables / your host's secret manager, never committed to git","In a public README so teammates can find them","In the frontend JavaScript bundle"],
  "correct":1,"explain":"Hardcoded or committed secrets are a common and serious security mistake; use env vars plus your platform's secret manager."},
 {"q":"What's the main reason to log requests as structured JSON instead of using print statements?",
  "options":["JSON looks nicer in the terminal","Structured logs can be queried, filtered, and monitored by observability tools; print statements can't","print() is slower","It's required by FastAPI"],
  "correct":1,"explain":"Structured logging is what makes your logs actually useful once you have real traffic &mdash; you can filter by error rate, latency, endpoint, etc."},
 {"q":"For a small personal project with no real users yet, how much auth infrastructure do you need?",
  "options":["A full custom-built session/password system from day one","Probably none yet &mdash; add a managed provider (Clerk/Auth.js) once real users/data are involved","OAuth2 with 5 providers minimum","None, ever"],
  "correct":1,"explain":"Auth is easy to over-engineer early; add it when you actually have users/data to protect, and use a managed provider rather than hand-rolling it."},
],
"resources":[
 {"text":"Fly.io docs","url":"https://fly.io/docs/"},
 {"text":"Vercel deployment docs","url":"https://vercel.com/docs/deployments/overview"},
]})

# DAY 14 -----------------------------------------------------------------
modules.append({
"id":"day14","file":"day14_capstone.html","day":"14","track":"cap","hours":"6+ hrs",
"title":"Capstone: End-to-End AI Forecasting App",
"objectives":[
 "Integrate the Deep Learning, Time Series, and Full-Stack tracks into one deployed project.",
 "Practice writing documentation that explains your own system to someone else.",
 "Leave the sprint with a real, working, publicly-accessible artifact for your portfolio.",
],
"lesson":[
 {"h":"The capstone brief","p":[
  "Build and deploy a small app: a user selects or uploads a time series, the backend runs one of your Day 7-9 forecasting models to produce a forecast, an LLM-powered endpoint (reusing Day 11's RAG pattern) explains the forecast in plain language grounded in the actual numbers, and the Next.js frontend displays an interactive chart plus the explanation. Name it whatever you like &mdash; treat it as the centerpiece project for your portfolio.",
 ]},
 {"h":"Completion checklist","p":[
  "Data pipeline: loads/accepts a time series in a known format. Model: one forecaster from Day 7-9 (pick your best performer from the comparison table), saved as a reusable artifact. Backend: FastAPI serving both a <code>/forecast</code> endpoint and an <code>/explain</code> endpoint. Frontend: deployed Next.js app calling both, with a chart and a plain-language summary. Deployment: both frontend and backend reachable from a public URL. Documentation: a README explaining the architecture, how to run it locally, and what you'd improve with more time.",
 ]},
 {"h":"What's next after these two weeks","p":[
  "Two weeks gets you real, working fluency &mdash; not mastery. To keep building: enter a time series or DL competition on Kaggle to stress-test what you've learned against a leaderboard; read a few of the original papers behind what you used (Attention Is All You Need, N-BEATS, TFT); explore MLOps (experiment tracking, model versioning, monitoring for drift) now that you've shipped something once; and keep building projects &mdash; the fastest way to retain any of this is to keep using it.",
 ]},
],
"exercise":{"intro":"Build, deploy, and document the capstone.","steps":[
 "Pick your best-performing forecaster from Day 7-9's comparison table for this project.",
 "Wire up <code>/forecast</code> (returns numeric forecast + chart data) and <code>/explain</code> (RAG-style: retrieves the forecast numbers/context and asks an LLM to summarize in plain language) endpoints on your Day 10-11 FastAPI service.",
 "Build the frontend dashboard page tying it together, reusing your Day 12 patterns.",
 "Deploy both frontend and backend following Day 13's process; verify the full flow works from the public URL.",
 "Write the README: architecture diagram (even a simple text one), setup instructions, results, and honest limitations/next steps.",
 "Do a final self-review against the completion checklist above before calling it done.",
]},
"quiz":[
 {"q":"What's the main goal of the capstone, structurally?",
  "options":["Learn a brand-new topic not covered in the sprint","Integrate pieces from every prior track into one coherent, deployed system","Maximize model accuracy above all else","Avoid using anything from Days 1-13"],
  "correct":1,"explain":"The capstone's value is in integration and shipping &mdash; tying together forecasting, backend, LLM explanation, and frontend into one real system."},
 {"q":"After finishing this 2-week sprint, what's the most reliable way to retain and deepen what you learned?",
  "options":["Stop practicing until you need it again","Keep building projects and testing yourself against real benchmarks (e.g. Kaggle)","Re-read the same lesson pages repeatedly without coding","Move to a completely unrelated field immediately"],
  "correct":1,"explain":"Two weeks builds working fluency, not mastery; continued applied practice is what converts that into durable skill."},
],
"resources":[]})

# ---------------------------------------------------------------------------
# RENDER ALL PAGES
# ---------------------------------------------------------------------------
for i, m in enumerate(modules):
    prev_file = modules[i-1]["file"] if i > 0 else None
    next_file = modules[i+1]["file"] if i < len(modules)-1 else None
    html_out = render_page(m, prev_file, next_file)
    with open(os.path.join(OUT_DIR, m["file"]), "w", encoding="utf-8") as f:
        f.write(html_out)

with open(os.path.join(OUT_DIR, "index.html"), "w", encoding="utf-8") as f:
    f.write(render_index(modules))

print(f"Generated {len(modules)} module pages + index.html in {OUT_DIR}")
