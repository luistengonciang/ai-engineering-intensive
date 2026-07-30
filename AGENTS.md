# AGENTS.md

Guidance for coding agents working in this repository.

## What this is

A self-contained, static, interactive course site on ML / Deep Learning / Time Series /
AI Engineering, plus two runnable capstone applications (`projects/`) and a growing set of
hands-on labs (`labs/`). **No build step, no bundler, no package manager anywhere in the
repo.** You open `site/index.html` in a browser and it works. Keep it that way — do not
introduce a framework, a build pipeline, or a `package.json` without being asked.

Everything is vanilla ES5-flavoured JavaScript, plain CSS custom properties, and hand-written
HTML. External dependencies are loaded from CDN in `<head>` (MathJax for equations, Pyodide
for the in-browser Python playgrounds).

## Layout

```
site/                     the course site itself — everything below is under this folder
  index.html               curriculum home; reads course-data.js
  module.html + module.js  renders one module (?id=…): lessons, MathJax, Pyodide, quiz, progress
  course-data.js           THE curriculum: TRACKS, COURSE_META, COURSE_MODULES[]
  course.css               all styling; every colour is a CSS variable, light + dark

  visualize.html           hub — every topic
  visualize-<topic>.html   one page per topic (neural-networks, pytorch, cnns,
                           transformers, time-series, forecasting)
  visualize-page.js        shared bootstrap for those pages
  visuals.js               ~6k lines: all 26 animation panels (the heart of the repo)

  projects.html/.js/-data.js   project ladder + resume-bullet generator
  flashcards.html/.js          spaced repetition, auto-built from quiz questions
  exam.html/.js                final exam
  pytorch.html + pytorch-tutorial.js

projects/                        runnable, deployable portfolio projects (see projects/README.md)
  01-forecasting-capstone/       FastAPI + Next.js forecasting service, RAG, drift monitoring, CI
  02-rag-qa-capstone/            FastAPI document Q&A RAG service + static frontend

labs/                     smaller hands-on exercises, one folder per module (see labs/README.md)

legacy/                   LEGACY. generate_course.py generated day01_*.html … day14_*.html;
                          superseded by site/course-data.js + site/module.html. Not linked
                          from site/index.html. Do not extend these; do not delete them
                          without asking.

PROJECT_LOG.md            dated log of every project/lab/finding added to this repo — add an
                          entry here whenever you finish one (see the template in that file)
```

## visuals.js — the important conventions

One IIFE. Everything private except `window.COURSE_VISUALS`.

**Panel registry.** Each panel is an entry in `REG`:

```js
REG.<id> = {
  title: "…",              // shown in the <summary>
  blurb: "…",              // one paragraph under the title — state the concept plainly
  html:  "…",              // markup string for the mount point
  math:  "…",              // MathJax prose shown beneath the canvas
  build: function (root) { /* … */ return redrawFn; }
};
```

`build(root)` wires controls and **must return a redraw function** — that function is
re-invoked on window resize and on theme flip. Panels that hold animation state must be
re-entrant: calling the returned function twice is normal and must not double-register
handlers or leak timers.

**Registered ids** (order matters only within a topic): `neuron, forward, activations, loss,
backprop, trainlab, conv, convshapes, pooling, featuremaps, attention, rnn, multihead, posenc,
decompose, stationarity, acfpacf, forecast, windowing, backtest, strategies, tstokens,
torchtensor, autograd, torchmodule, trainloop`.

**Topics.** `TOPICS` (near the bottom of the file) maps a topic key → `{label, badge, heading,
blurb, page, modules, ids, short}`. A panel is only reachable if its id appears in some topic's
`ids`. Add a new panel → add its id to a topic, or it is orphaned.

**DOM access inside a panel** is exclusively via `data-el="name"` attributes and the local
`q("name")` helper. Never use global ids or classes to find controls — several panels are
mounted on the same page.

**Canvas helpers** (module-private, use them rather than raw canvas calls):

| helper | purpose |
| --- | --- |
| `setup(canvasEl, cssHeight)` | returns `{ctx, w, h, fit()}`; handles devicePixelRatio |
| `clear(o)` | clears the canvas |
| `pal()` | the theme palette — **always** call this inside `draw()`, never cache it |
| `txt(ctx,s,x,y,col,size,align,weight)` | monospace text |
| `fitText(…,maxW,…)` | text that shrinks then ellipsises to fit a width |
| `rgba(hex,a)`, `mix(a,b,t)` | colour maths |
| `rr(ctx,x,y,w,h,r)` | rounded-rect path |

**Colour rule.** Never hard-code a colour in a panel. Use the `pal()` keys: `bg, line, txt,
dim, dim2, acc, pos, neg, warn, hot, ok, vio, onAcc`, plus `P.dark` for a light/dark branch.
Both themes must be legible; check `data-theme="dark"` on `<html>`.

**Numbers rule.** Every number rendered on screen is computed live in the browser from the
same equations shown beside it. There are no precomputed frames and no hard-coded results.
If you change a formula, the display changes with it — that is the point of the repo.

## House style

- ES5 syntax in `visuals.js` (`var`, `function`, no arrow functions, no template literals,
  no optional chaining). The rest of the site is loose ES6 but stays dependency-free.
- 2-space indent. Double quotes in JS.
- Section banners `/* ═══ n · NAME ═══ */` separate panels in `visuals.js` — keep the numbering
  consistent when inserting.
- British spelling in prose ("visualise", "normalisation", "colour"). Match it.
- Prose is explanatory and precise, never breathless. Define a term before using it. Prefer
  "the receptive field is the width of the patch of the original image one activation depends
  on" over "the receptive field grows".
- Em dashes and proper typography (×, →, ₀₁ subscripts, ≈) are used throughout — the panels are
  monospace-rendered, so stick to characters that render in a monospace font.

## Testing

There is no test runner at the root. Verify JS changes like this:

```bash
node --check site/visuals.js          # syntax
```

For behavioural checks, `visuals.js` can be driven headlessly under jsdom with a stubbed
2-D context (`HTMLCanvasElement.prototype.getContext`, plus a `clientWidth` shim), then:

```js
window.COURSE_VISUALS.mount(host, ["<panelId>"], { openAll: true });
```

Mount failures are swallowed and rendered as `<p class="viz-note">This visualisation failed
to load: …</p>` — **check for that element**, an exception will not propagate. Then drive the
controls by setting `[data-el=…].value` and dispatching `input`/`change`, and sweep the full
parameter space (every architecture × depth × input size). A panel must never throw on any
slider combination; degenerate stacks are handled by bailing out early with a message on the
canvas, not by an exception.

Capstone backends have real tests:

```bash
cd projects/01-forecasting-capstone/backend && pytest   # also runs in .github/workflows/ci.yml
cd projects/02-rag-qa-capstone/backend && pytest
```

## Git

- On `main`; hosted at https://github.com/luistengonciang/ai-engineering-intensive (`origin`).
  It is a public portfolio repo — GitHub Actions runs on every push and PR, so a red build
  is visible to anyone. Do not push work that fails `pytest` or the `node --check` lint.
- The root `.gitignore` exists for a reason: a backend `.venv` under `projects/` can run to
  **200+ MB of macOS-compiled wheels**. Never `git add -f` a virtualenv, `node_modules`,
  `model.pkl`, or `*.bak`. Check `git status` before staging broadly.
- The working folder lives under a path containing spaces and commas — quote paths in shell
  commands.
- When you add a project, lab, or notable finding, add a dated entry to `PROJECT_LOG.md`
  (template at the top of that file) — that log is the running record recruiters and future
  sessions read to see what's here without opening every folder.

## Things that will bite you

- **`site/visuals.js` is ~360 KB.** Do not read it whole; grep for the `REG.<id>` banner and
  read that range. There is a `site/visuals.js.bak` next to it — it is gitignored and stale;
  never edit or restore it without being asked.
- **`pal()` must be called inside `draw()`.** Caching it breaks the theme toggle silently.
- **Panel `<pre>` panels are `white-space: pre`** with `max-height: 460px; overflow: auto`.
  Keep monospace table lines under ~46 characters or they scroll horizontally. Build columns
  with `padEnd`/`padStart` from a single row helper so the header cannot drift out of
  alignment with the rows.
- **`slot`/label collision.** Panels that lay out a variable number of blocks across the canvas
  width must degrade: hide labels when the per-item width drops, and use `fitText` rather than
  `txt` for anything user-parameterised.
- The course content in `site/course-data.js` cites primary sources (papers, textbooks,
  official docs). If you add or edit a lesson, cite a real source; do not invent citations or
  numbers.
