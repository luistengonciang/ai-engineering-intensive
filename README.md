# AI Engineering Intensive

A rigorous, interactive, source-grounded course on **Machine Learning, Deep Learning, Time Series, and AI Engineering** — expanded from a 14-day syllabus into a full data-driven website, two deployable capstone applications, and a growing set of hands-on labs.

[![CI](https://github.com/luistengonciang/ai-engineering-intensive/actions/workflows/ci.yml/badge.svg)](https://github.com/luistengonciang/ai-engineering-intensive/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Built by **Luis Tengonciang** — Ateneo de Manila University.

## Quick links

| | |
|---|---|
| 🌐 **Live site** | **[luistengonciang.github.io/ai-engineering-intensive](https://luistengonciang.github.io/ai-engineering-intensive/)** — or open [`site/index.html`](site/index.html) locally (no build step, no server) |
| 🚀 **Projects** | [`projects/`](projects/) — two runnable, deployable capstones (FastAPI + Next.js forecasting, RAG document Q&A) |
| 🧪 **Labs** | [`labs/`](labs/) — smaller hands-on exercises, one folder per module |
| 📓 **Project log** | [`PROJECT_LOG.md`](PROJECT_LOG.md) — dated record of everything built and learned here |
| 📦 **Legacy** | [`legacy/`](legacy/) — superseded first draft of the site, kept for history |

## Skills demonstrated

- **ML / DL fundamentals** — bias–variance, leakage-safe evaluation, CNNs, Transformers, backprop implemented and gradient-checked by hand
- **Time series** — classical decomposition/ACF-PACF through ML/DL forecasting to zero-shot foundation models (Chronos, TimesFM)
- **Backend engineering** — FastAPI services with validated schemas, health checks, and containerization (`projects/01-forecasting-capstone/`)
- **Frontend engineering** — Next.js/TypeScript with a client/server secret boundary (`projects/01-forecasting-capstone/frontend/`)
- **LLMs / RAG** — retrieval-augmented generation with grounding and prompt-injection guards (`projects/02-rag-qa-capstone/`)
- **MLOps** — drift monitoring (KS test), CI (`.github/workflows/ci.yml`), Docker Compose
- **Instructional / technical content design** — an entire course platform authored from scratch: curriculum, quizzes, an animation engine with independently-verified numbers, spaced repetition

## Open the course

Clone the repo, then open the site — no build step, no server required (though any static server works too):

```bash
git clone https://github.com/luistengonciang/ai-engineering-intensive.git
```

Then open **`site/index.html`** in any modern browser.

## What's inside

- **18 modules across 6 tracks** — ML Foundations → Deep Learning → Time Series → AI Engineering → Capstone → **Advanced Topics** (Bayesian ML, Reinforcement Learning, Generative Models, LLM Agents).
- **64 lessons** with intuition, the underlying math (rendered with MathJax), and real code.
- **18 interactive code playgrounds** — real Python (NumPy / SciPy / scikit-learn / **matplotlib**) that runs *in your browser* via [Pyodide](https://pyodide.org/). Several render live plots. Edit it, run it, break it.
- **A PyTorch tutorial** (`site/pytorch.html`) — a twelve-chapter written tutorial (tensors, broadcasting, autograd, `nn.Module`, `DataLoader`, the training loop, checkpointing, GPU memory) plus four paired panels on `site/visualize-pytorch.html`.
- **An animated visualiser** — **26 interactive panels** across six topics, each on its own page and all gathered on the hub (`site/visualize.html`):
  - *Neural networks (Days 2–3)* — a live neuron, an animated forward pass printing its own matrix arithmetic, an activation/derivative explorer, a loss inspector, backpropagation step by step with the full chain-rule derivation, and a training laboratory that trains a real MLP in-browser on five toy datasets.
  - *PyTorch* — shape broadcasting, an autograd tape recorded and replayed, what `nn.Module` actually registers, and what each line of the training loop owns.
  - *Convolutional networks (Day 4)* — a kernel crawling across an image with the dot product spelled out term by term, a shape and receptive-field calculator, max/average pooling with gradient routing, and a filter bank producing many feature maps.
  - *Sequences & Transformers (Day 5)* — RNN gradients vanishing or exploding across time, scaled dot-product attention in four stages with the real Q/K/V matrices, multi-head attention, and sinusoidal positional encoding.
  - *Time series (Day 7)* — decomposition into trend/season/remainder, stationarity and differencing with rolling statistics, ACF and PACF correlograms with significance bands over simulated AR/MA processes, and forecasts with prediction intervals against the baselines.
  - *Forecasting at scale (Days 8–9)* — a sliding window turning a series into a supervised design matrix, time-aware backtesting versus random K-fold, direct/recursive/multi-output multi-step strategies, and how Chronos and TimesFM tokenize numbers.

  Every number on screen is computed live and checked against independent references: convolution, pooling, softmax, attention, the receptive-field recursion, ACF/PACF (Durbin–Levinson against a direct Yule–Walker solve, plus convergence to theoretical values), differencing, quantisation bounds, forecast-interval growth, and both backpropagation implementations (gradient-checked against central differences, worst relative error &lt; 1e-7).
- **A project ladder** (`site/projects.html`) — **eight portfolio projects** escalating from a clean tabular baseline to a deployed, monitored system, each built around one differentiator that survives a technical interview. Every project ships with a real, link-checked public dataset (licence noted), an objectives list, a checkable milestone plan (71 milestones total), starter code, a three-level done-ness rubric, common failure modes, and a **resume-bullet generator** — type in your actual numbers and the bullets rewrite themselves, with unfilled metrics highlighted so you never ship a bullet without a number. Three suggested sequencings (shortest credible path, research-leaning, AI-engineering-leaning) sit above the ladder.
- **72 quiz questions** with instant feedback and explanations.
- **Spaced-repetition flashcards** (`site/flashcards.html`) auto-built from every quiz — a Leitner schedule brings hard cards back sooner.
- **A comprehensive final exam** (`site/exam.html`) — 25 questions across all tracks, shuffled each attempt, scored with a per-track breakdown.
- **Per-module notes** and **progress export/import** (JSON — modules, notes, flashcards, and project milestones) so your work survives a browser wipe.
- **Per-module assignments with rubrics**, built into the site itself (distinct from the repo-level `labs/` below, which holds completed exercises).
- **110+ primary-source references** — research papers (Attention Is All You Need, ResNet, Adam, LoRA, Chronos, TimesFM, Moirai, RAG, DQN, PPO, VAE, GAN, Diffusion, ReAct…), canonical textbooks (ISLR, ESL, Goodfellow, Hyndman's *FPP3*, Sutton & Barto, Gelman's *BDA*), and official docs.
- **Two runnable capstones** (`projects/`) — a forecasting system (`01-forecasting-capstone/`, FastAPI + Next.js + RAG + drift monitoring) and a document Q&A RAG service (`02-rag-qa-capstone/`), each with tests and CI.
- **Hands-on labs** (`labs/`) — smaller module-by-module exercises: honest evaluation and leakage on real data, a neural net's backward pass coded by hand, a FastAPI serving pattern.
- **Progress tracking** — mark modules complete; a dashboard shows overall and per-track progress. Saved locally in your browser (nothing is sent anywhere).

## Repository structure

```
.
├── site/                 the course site — open site/index.html (this README's "Files" table below)
│   ├── index.html, module.html/js, course-data.js, course.css
│   ├── visualize*.html, visuals.js, visualize-page.js         the animated visualiser
│   ├── pytorch.html, pytorch-tutorial.js                      the PyTorch tutorial
│   └── flashcards.*, exam.*, projects.html/js/-data.js        flashcards, exam, project ladder
│
├── projects/            runnable, deployable portfolio projects (see projects/README.md)
│   ├── 01-forecasting-capstone/
│   └── 02-rag-qa-capstone/
├── labs/                smaller hands-on exercises, one folder per module (see labs/README.md)
├── legacy/               superseded first-draft site (day01…day14.html), kept for history
│
├── PROJECT_LOG.md       dated log of everything built and learned here
├── AGENTS.md            conventions for coding agents working in this repo
└── .github/workflows/   CI — tests both capstones and syntax-checks the site's core JS
```

## Files

All paths below are relative to `site/`.

| File | Role |
|------|------|
| `index.html` | Landing page: progress dashboard, track overview, searchable/filterable module grid |
| `module.html` | Shell that renders any module (loads MathJax + Pyodide) |
| `module.js` | Renders a module by `?id=` and wires up lessons, quiz, playground, progress |
| `course-data.js` | **All course content** — the single source of truth. Edit here to add/change lessons |
| `visualize.html` | Visualiser hub — all 26 panels, grouped by topic |
| `visualize-neural-networks.html` | Days 2–3 panels + neural-network reference sheet |
| `visualize-pytorch.html` | PyTorch panels (tensors, autograd, `nn.Module`, training loop) |
| `visualize-cnns.html` | Day 4 panels + CNN reference sheet |
| `visualize-transformers.html` | Day 5 panels + Transformer reference sheet |
| `visualize-time-series.html` | Day 7 panels + classical forecasting reference sheet |
| `visualize-forecasting.html` | Days 8–9 panels + ML/foundation-model reference sheet |
| `visuals.js` | The visualisation engine — all panels and topics, registered by id |
| `visualize-page.js` | Shared page bootstrap, driven by `<body data-topic="…">` |
| `pytorch.html` / `pytorch-tutorial.js` | Twelve-chapter written PyTorch tutorial |
| `flashcards.html` / `flashcards.js` | Spaced-repetition deck built from every quiz question |
| `exam.html` / `exam.js` | Final exam across all tracks |
| `projects.html` / `projects.js` | Project ladder — milestone tracking, rubrics, resume-bullet generator |
| `projects-data.js` | **All project content** — datasets, objectives, milestones, rubrics, bullet templates |
| `course.css` | Shared styling |

## Extending it

Everything lives in `site/course-data.js` as a plain array of module objects. Add a lesson, a quiz question, or a whole new module by editing that one file — the engine renders it automatically. Playground code should be self-contained Python using only packages Pyodide provides (numpy, scipy, scikit-learn, pandas).

### The project ladder

Projects live in the `PROJECTS` array in `site/projects-data.js`. Each entry needs a `dataset` and `alt` (name, url, size, license, note), `objectives`, `milestones` (plain strings — the checklist is generated), `starter.code`, a three-row `rubric`, `metrics` (key/label/placeholder), and `bullets` written with `{key}` placeholders that must resolve against those metric keys. `PROJECT_PATHS` at the bottom defines the suggested sequencings. A deep link like `projects.html#p4-load-forecasting` opens and scrolls to that project.

### The visualiser

Panels live in the `REG` object in `site/visuals.js`; topics (which panels appear on which page) live in `TOPICS` just below it. Panels initialise lazily the first time they are opened, and any page accepts a deep link — `visualize-cnns.html#pooling` opens and scrolls to that panel.

| Topic | Page (under `site/`) | Panel ids |
|-------|------|-----------|
| `neural-networks` | `visualize-neural-networks.html` | `neuron`, `forward`, `activations`, `loss`, `backprop`, `trainlab` |
| `pytorch` | `visualize-pytorch.html` | `torchtensor`, `autograd`, `torchmodule`, `trainloop` |
| `cnns` | `visualize-cnns.html` | `conv`, `convshapes`, `pooling`, `featuremaps` |
| `transformers` | `visualize-transformers.html` | `rnn`, `attention`, `multihead`, `posenc` |
| `time-series` | `visualize-time-series.html` | `decompose`, `stationarity`, `acfpacf`, `forecast` |
| `forecasting` | `visualize-forecasting.html` | `windowing`, `backtest`, `strategies`, `tstokens` |

**Adding a page.** Copy any `visualize-*.html`, change `<body data-topic="…">`, and add the matching entry to `TOPICS`. `visualize-page.js` builds the header, topic switcher, jump bar and scrollspy from that entry alone.

**Adding a panel.** Add an entry to `REG` with `{title, blurb, html, math, build(root)}`, then list its id in a topic. `build` receives the mounted element and returns a redraw function, which the engine calls on window resize and on light/dark theme flips. Draw with colours from `pal()` so the panel follows the theme; use `$$…$$` or `\[…\]` for display maths and remember MathJax allows only one `\tag{}` per expression.

**Linking a module to a panel.** Give the module a `visualize` key in `course-data.js`:

```js
{ id: "cnns-vision", …, visualize: "visualize-cnns.html#conv" }
```

`module.js` then renders a **Visualize it** card linking straight there, and the module card on the landing page picks up a ◈ badge.

### Adding a new project

Portfolio projects (runnable apps, not exercises) go under `projects/`. Create
`projects/NN-short-name/` with its own `README.md`, add a row to
[`projects/README.md`](projects/README.md), and log it in
[`PROJECT_LOG.md`](PROJECT_LOG.md). If it has a backend with tests, add a job
to [`.github/workflows/ci.yml`](.github/workflows/ci.yml) so it gets CI too.

### Adding a lab or a finding

Smaller, rougher work — a script, a notebook, a benchmark result — goes under
`labs/module-NN-short-name/` (see [`labs/README.md`](labs/README.md) for the
pattern) or, if it doesn't warrant its own folder, straight into
[`PROJECT_LOG.md`](PROJECT_LOG.md) as a **Finding** entry.

## Tracks

1. **ML Foundations** — the learning problem as risk minimization, bias–variance, honest evaluation.
2. **Deep Learning** — backprop from scratch → optimization/regularization → CNNs → Transformers → transfer learning.
3. **Time Series** — classical (ARIMA/ETS) → ML & deep forecasting → zero-shot foundation models.
4. **AI Engineering** — FastAPI serving → LLMs & RAG → React/Next.js frontends → deployment, MLOps & drift.
5. **Capstone** — one integrated, deployed, documented end-to-end forecasting system.

*Built as a self-study curriculum. Verify recent foundation-model benchmark claims against current sources — that field moves fast.*
