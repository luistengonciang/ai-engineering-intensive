# AI Engineering Intensive

A rigorous, interactive, source-grounded course on **Machine Learning, Deep Learning, Time Series, and AI Engineering** — expanded from the original 14-day syllabus into a full data-driven website.

## Open the course

Open **`index.html`** in any modern browser. That's it — no build step, no server required (though any static server works too).

## What's inside

- **18 modules across 6 tracks** — ML Foundations → Deep Learning → Time Series → AI Engineering → Capstone → **Advanced Topics** (Bayesian ML, Reinforcement Learning, Generative Models, LLM Agents).
- **64 lessons** with intuition, the underlying math (rendered with MathJax), and real code.
- **18 interactive code playgrounds** — real Python (NumPy / SciPy / scikit-learn / **matplotlib**) that runs *in your browser* via [Pyodide](https://pyodide.org/). Several render live plots. Edit it, run it, break it.
- **An animated visualiser** — **22 interactive panels** across five topics, each on its own page and all gathered on the hub (`visualize.html`):
  - *Neural networks (Days 2–3)* — a live neuron, an animated forward pass printing its own matrix arithmetic, an activation/derivative explorer, a loss inspector, backpropagation step by step with the full chain-rule derivation, and a training laboratory that trains a real MLP in-browser on five toy datasets.
  - *Convolutional networks (Day 4)* — a kernel crawling across an image with the dot product spelled out term by term, a shape and receptive-field calculator, max/average pooling with gradient routing, and a filter bank producing many feature maps.
  - *Sequences & Transformers (Day 5)* — RNN gradients vanishing or exploding across time, scaled dot-product attention in four stages with the real Q/K/V matrices, multi-head attention, and sinusoidal positional encoding.
  - *Time series (Day 7)* — decomposition into trend/season/remainder, stationarity and differencing with rolling statistics, ACF and PACF correlograms with significance bands over simulated AR/MA processes, and forecasts with prediction intervals against the baselines.
  - *Forecasting at scale (Days 8–9)* — a sliding window turning a series into a supervised design matrix, time-aware backtesting versus random K-fold, direct/recursive/multi-output multi-step strategies, and how Chronos and TimesFM tokenize numbers.

  Every number on screen is computed live and checked against independent references: convolution, pooling, softmax, attention, the receptive-field recursion, ACF/PACF (Durbin–Levinson against a direct Yule–Walker solve, plus convergence to theoretical values), differencing, quantisation bounds, forecast-interval growth, and both backpropagation implementations (gradient-checked against central differences, worst relative error &lt; 1e-7).
- **A project ladder** (`projects.html`) — **eight portfolio projects** escalating from a clean tabular baseline to a deployed, monitored system, each built around one differentiator that survives a technical interview. Every project ships with a real, link-checked public dataset (licence noted), an objectives list, a checkable milestone plan (71 milestones total), starter code, a three-level done-ness rubric, common failure modes, and a **resume-bullet generator** — type in your actual numbers and the bullets rewrite themselves, with unfilled metrics highlighted so you never ship a bullet without a number. Three suggested sequencings (shortest credible path, research-leaning, AI-engineering-leaning) sit above the ladder.
- **72 quiz questions** with instant feedback and explanations.
- **Spaced-repetition flashcards** (`flashcards.html`) auto-built from every quiz — a Leitner schedule brings hard cards back sooner.
- **A comprehensive final exam** (`exam.html`) — 25 questions across all tracks, shuffled each attempt, scored with a per-track breakdown.
- **Per-module notes** and **progress export/import** (JSON — modules, notes, flashcards, and project milestones) so your work survives a browser wipe.
- **Hands-on labs + assignments with rubrics** for every module.
- **110+ primary-source references** — research papers (Attention Is All You Need, ResNet, Adam, LoRA, Chronos, TimesFM, Moirai, RAG, DQN, PPO, VAE, GAN, Diffusion, ReAct…), canonical textbooks (ISLR, ESL, Goodfellow, Hyndman's *FPP3*, Sutton & Barto, Gelman's *BDA*), and official docs.
- **Two runnable capstones** — a forecasting system (`capstone-reference-solution/`, FastAPI + Next.js + RAG + drift monitoring) and a document Q&A RAG service (`second-capstone-rag-qa/`), each with tests and CI.
- **Progress tracking** — mark modules complete; a dashboard shows overall and per-track progress. Saved locally in your browser (nothing is sent anywhere).

## Files

| File | Role |
|------|------|
| `index.html` | Landing page: progress dashboard, track overview, searchable/filterable module grid |
| `module.html` | Shell that renders any module (loads MathJax + Pyodide) |
| `module.js` | Renders a module by `?id=` and wires up lessons, quiz, playground, progress |
| `course-data.js` | **All course content** — the single source of truth. Edit here to add/change lessons |
| `visualize.html` | Visualiser hub — all 22 panels, grouped by topic |
| `visualize-neural-networks.html` | Days 2–3 panels + neural-network reference sheet |
| `visualize-cnns.html` | Day 4 panels + CNN reference sheet |
| `visualize-transformers.html` | Day 5 panels + Transformer reference sheet |
| `visualize-time-series.html` | Day 7 panels + classical forecasting reference sheet |
| `visualize-forecasting.html` | Days 8–9 panels + ML/foundation-model reference sheet |
| `visuals.js` | The visualisation engine — all panels and topics, registered by id |
| `visualize-page.js` | Shared page bootstrap, driven by `<body data-topic="…">` |
| `flashcards.html` / `flashcards.js` | Spaced-repetition deck built from every quiz question |
| `exam.html` / `exam.js` | Final exam across all tracks |
| `projects.html` / `projects.js` | Project ladder — milestone tracking, rubrics, resume-bullet generator |
| `projects-data.js` | **All project content** — datasets, objectives, milestones, rubrics, bullet templates |
| `course.css` | Shared styling |

## Extending it

Everything lives in `course-data.js` as a plain array of module objects. Add a lesson, a quiz question, or a whole new module by editing that one file — the engine renders it automatically. Playground code should be self-contained Python using only packages Pyodide provides (numpy, scipy, scikit-learn, pandas).

### The project ladder

Projects live in the `PROJECTS` array in `projects-data.js`. Each entry needs a `dataset` and `alt` (name, url, size, license, note), `objectives`, `milestones` (plain strings — the checklist is generated), `starter.code`, a three-row `rubric`, `metrics` (key/label/placeholder), and `bullets` written with `{key}` placeholders that must resolve against those metric keys. `PROJECT_PATHS` at the bottom defines the suggested sequencings. A deep link like `projects.html#p4-load-forecasting` opens and scrolls to that project.

### The visualiser

Panels live in the `REG` object in `visuals.js`; topics (which panels appear on which page) live in `TOPICS` just below it. Panels initialise lazily the first time they are opened, and any page accepts a deep link — `visualize-cnns.html#pooling` opens and scrolls to that panel.

| Topic | Page | Panel ids |
|-------|------|-----------|
| `neural-networks` | `visualize-neural-networks.html` | `neuron`, `forward`, `activations`, `loss`, `backprop`, `trainlab` |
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

## Tracks

1. **ML Foundations** — the learning problem as risk minimization, bias–variance, honest evaluation.
2. **Deep Learning** — backprop from scratch → optimization/regularization → CNNs → Transformers → transfer learning.
3. **Time Series** — classical (ARIMA/ETS) → ML & deep forecasting → zero-shot foundation models.
4. **AI Engineering** — FastAPI serving → LLMs & RAG → React/Next.js frontends → deployment, MLOps & drift.
5. **Capstone** — one integrated, deployed, documented end-to-end forecasting system.

*Built as a self-study curriculum. Verify recent foundation-model benchmark claims against current sources — that field moves fast.*
