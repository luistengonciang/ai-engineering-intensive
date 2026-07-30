/* =========================================================================
   COURSE DATA — ML · Deep Learning · Time Series · AI Engineering
   A rigorous, source-grounded curriculum authored for an Applied Math &
   Data Science student. Every module cites primary sources: research
   papers, canonical textbooks, and official documentation.

   Data model consumed by module.js and index.html.
   ========================================================================= */

const TRACKS = {
  foundations:   { label: "ML Foundations", color: "#64748b" },
  "deep-learning": { label: "Deep Learning", color: "#2563eb" },
  "time-series": { label: "Time Series", color: "#7c3aed" },
  "ai-engineering": { label: "AI Engineering", color: "#059669" },
  capstone:      { label: "Capstone", color: "#d97706" },
  advanced:      { label: "Advanced Topics", color: "#db2777" }
};

const COURSE_META = {
  title: "AI Engineering Intensive",
  subtitle: "Machine Learning · Deep Learning · Time Series · AI Engineering",
  tagline: "A rigorous, build-first curriculum grounded in primary sources — papers, textbooks, and official docs.",
  audience: "Built for an Applied Mathematics & Data Science student who wants depth: derive it, code it, deploy it."
};

const COURSE_MODULES = [
/* ======================================================================
   MODULE 1 — DAY 1
   ====================================================================== */
{
  id: "ml-foundations",
  day: "Day 1",
  track: "foundations",
  title: "The Learning Problem & ML Foundations",
  hours: "4–6 hrs",
  summary: "Reframe supervised learning as risk minimization, and build the statistical vocabulary — bias–variance, generalization, regularization, evaluation — that the entire course rests on.",
  objectives: [
    "State supervised learning formally as empirical risk minimization over a hypothesis class.",
    "Explain the bias–variance decomposition and connect it to under/overfitting.",
    "Design honest evaluation: train/validation/test splits, cross-validation, and leakage avoidance.",
    "Choose metrics that match the cost of being wrong, and know when deep learning is *not* worth it."
  ],
  lessons: [
    {
      title: "1. Supervised learning is risk minimization",
      html: `
<p>A supervised problem assumes data <em>(x, y)</em> is drawn i.i.d. from an unknown distribution \\(P(X, Y)\\). We pick a hypothesis class \\(\\mathcal{H}\\) (linear models, trees, neural nets) and a loss \\(L(\\hat y, y)\\). The goal is to minimize the <strong>expected risk</strong>:</p>
<p class="formula">\\( R(f) = \\mathbb{E}_{(x,y)\\sim P}\\big[\\, L(f(x), y) \\,\\big] \\)</p>
<p>We can't compute this — \\(P\\) is unknown. So we minimize the <strong>empirical risk</strong> over our \\(n\\) samples, the quantity a training loop actually optimizes:</p>
<p class="formula">\\( \\hat R(f) = \\frac{1}{n}\\sum_{i=1}^{n} L(f(x_i), y_i) \\)</p>
<p>Everything downstream — regularization, validation, more data — is a strategy to make \\(\\hat R(f)\\) a trustworthy stand-in for \\(R(f)\\). This framing (Vapnik's empirical risk minimization) is the reason a low training loss does <em>not</em> guarantee a good model: you optimized the wrong quantity's estimate.</p>`
    },
    {
      title: "2. The bias–variance decomposition",
      html: `
<p>For squared-error regression, the expected test error at a point decomposes exactly into three terms:</p>
<p class="formula">\\( \\mathbb{E}\\big[(y - \\hat f(x))^2\\big] = \\underbrace{\\big(\\text{Bias}[\\hat f(x)]\\big)^2}_{\\text{too simple}} + \\underbrace{\\text{Var}[\\hat f(x)]}_{\\text{too sensitive}} + \\underbrace{\\sigma^2}_{\\text{irreducible noise}} \\)</p>
<p><strong>High bias</strong> = the model class can't represent the true pattern (underfitting): both train and test error are high and close. <strong>High variance</strong> = the model changes a lot with the training sample and fits noise (overfitting): low train error, high test error, large gap. The irreducible term \\(\\sigma^2\\) is a floor no model beats.</p>
<p>Every knob you turn trades bias for variance: more capacity lowers bias but raises variance; more regularization or more data lowers variance. The art is finding the balance for <em>your</em> data budget. (Note: modern over-parameterized deep nets show a "double descent" wrinkle in this classic picture — Belkin et al., 2019 — but the decomposition remains the right first mental model.)</p>`
    },
    {
      title: "3. Honest evaluation & leakage",
      html: `
<p>Split data three ways: <strong>train</strong> to fit parameters, <strong>validation</strong> to tune hyperparameters and select models, <strong>test</strong> touched exactly once to report a number you can trust. The reason you need both validation and test: every hyperparameter choice made on the validation set leaks information into your model, so validation performance is optimistically biased. The test set stays sealed to give an unbiased final estimate.</p>
<p>When data is scarce, use <strong>k-fold cross-validation</strong>: partition into k folds, train on k−1, validate on the held-out fold, rotate, average. For time series this is <em>invalid</em> — you must never train on the future (covered in Module 7).</p>
<p><strong>Data leakage</strong> is the silent killer: any information from the test set sneaking into training — fitting a scaler on the full dataset before splitting, target-derived features, duplicate rows across splits. A model with leakage looks brilliant in development and collapses in production.</p>`
    },
    {
      title: "4. Metrics & when to skip deep learning",
      html: `
<p>Metrics encode values. Classification: accuracy is misleading under class imbalance — reach for <strong>precision, recall, F1</strong>, and <strong>ROC-AUC / PR-AUC</strong>. Regression: <strong>RMSE</strong> (penalizes large errors), <strong>MAE</strong> (robust, interpretable). Choose by the real cost of each error type: a fraud filter that misses fraud (false negative) and one that blocks good customers (false positive) are not equally bad.</p>
<p>Deep learning's advantage is <strong>representation learning</strong> on unstructured, high-dimensional data — pixels, audio, text, long sequences — where hand-crafted features can't scale. On small, structured, tabular datasets, gradient-boosted trees (LightGBM, XGBoost) frequently beat neural nets while being cheaper and more interpretable. Reach for deep learning when the raw signal is unstructured and you have data and compute to justify it — not by default.</p>`
    }
  ],
  playground: {
    title: "See bias–variance in one plot",
    description: "Fit polynomials of increasing degree to noisy data and watch train error fall while test error turns back up — overfitting, live. Runs real scikit-learn in your browser.",
    code: `import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
def true_f(x): return np.sin(1.5 * np.pi * x)

# Noisy sample; SHUFFLED split so test points are interpolated, not extrapolated
X = rng.uniform(0, 1, 80)
y = true_f(X) + rng.normal(0, 0.15, X.shape)
Xtr, Xte, ytr, yte = train_test_split(X[:, None], y, test_size=0.4, random_state=0)

degrees = [1, 2, 3, 4, 6, 10, 16]
tr_errs, te_errs = [], []
best_deg, best_te = None, 1e9
print(f"{'degree':>6} | {'train RMSE':>10} | {'test RMSE':>10}  <- watch this")
print("-" * 46)
for deg in degrees:
    model = make_pipeline(PolynomialFeatures(deg), Ridge(alpha=1e-6))
    model.fit(Xtr, ytr)
    tr = mean_squared_error(ytr, model.predict(Xtr)) ** 0.5
    te = mean_squared_error(yte, model.predict(Xte)) ** 0.5
    tr_errs.append(tr); te_errs.append(te)
    if te < best_te: best_te, best_deg = te, deg
    print(f"{deg:>6} | {tr:>10.3f} | {te:>10.3f}")

print(f"\\nTest RMSE is U-shaped — lowest at degree {best_deg}. The upturn IS overfitting.")

# --- visualize the classic bias-variance U-curve ---
import matplotlib.pyplot as plt
plt.figure(figsize=(6.5, 4))
plt.plot(degrees, tr_errs, 'o-', label='train RMSE', color='#2563eb')
plt.plot(degrees, te_errs, 's-', label='test RMSE', color='#dc2626')
plt.axvline(best_deg, ls='--', color='#16a34a', alpha=.7, label=f'sweet spot (deg {best_deg})')
plt.xlabel('polynomial degree (model complexity)'); plt.ylabel('RMSE')
plt.title('Bias–Variance Trade-off'); plt.legend(); plt.grid(alpha=.3)
plt.ylim(0, min(1.0, max(te_errs) * 1.1)); plt.tight_layout(); plt.show()`
  },
  lab: {
    title: "Build a leakage-proof evaluation harness",
    context: "Use any tabular dataset you like (scikit-learn's California housing or a Kaggle set).",
    steps: [
      "Split into train/val/test FIRST, before any preprocessing. Fit every transformer (scaler, encoder) on train only.",
      "Establish a baseline: a constant/mean predictor for regression, or majority class for classification. Report its metric.",
      "Fit a simple model (linear/logistic) and a gradient-boosting model (LightGBM). Compare on validation.",
      "Deliberately introduce leakage (fit the scaler on the full dataset) and measure how much the validation score inflates.",
      "Write down your primary metric and two guardrail metrics, justified by error costs."
    ],
    deliverable: "A notebook with a baseline table, a clean vs. leaked comparison, and a short note on why your chosen metric fits the decision."
  },
  assignment: {
    prompt: "Write a 600–800 word evaluation plan for a prediction task of your choice: define population, target, split strategy, baseline, primary + guardrail metrics, and the two most likely leakage paths.",
    rubric: [
      ["Framing", "Population, target, and the decision predictions will drive are explicit."],
      ["Validity", "Split design names and prevents specific leakage paths."],
      ["Metrics", "Primary and guardrail metrics are justified by real error costs, not convention."],
      ["Judgment", "States whether deep learning is warranted and why."]
    ]
  },
  quiz: [
    { prompt: "A model scores 99% train accuracy and 62% validation accuracy. This is a symptom of:",
      options: ["High bias (underfitting)", "High variance (overfitting)", "A broken metric", "Irreducible noise"],
      answer: 1,
      explanation: "A large train–validation gap is the classic overfitting signature: the model fit noise instead of generalizable structure — high variance." },
    { prompt: "Why keep a separate test set in addition to a validation set?",
      options: ["Test sets train faster", "Tuning on validation makes its score optimistically biased, so it's no longer an honest estimate", "Only deep learning needs a test set", "You don't — validation is enough"],
      answer: 1,
      explanation: "Each hyperparameter choice leaks validation information into the model. A test set touched once gives an unbiased final number." },
    { prompt: "Fitting a StandardScaler on the entire dataset before splitting into train/test is an example of:",
      options: ["Regularization", "Data leakage", "Cross-validation", "Feature selection"],
      answer: 1,
      explanation: "Test-set statistics leak into training via the scaler, inflating measured performance. Always fit preprocessing on train only." },
    { prompt: "On a small structured tabular dataset with 20 features, the strongest default choice is often:",
      options: ["A deep neural network", "Gradient-boosted trees (LightGBM/XGBoost)", "A transformer", "K-means"],
      answer: 1,
      explanation: "Deep learning shines on unstructured high-dimensional data. On small tabular data, gradient boosting is usually stronger, cheaper, and more interpretable." }
  ],
  readings: [
    ["James, Witten, Hastie & Tibshirani — An Introduction to Statistical Learning (free PDF)", "https://www.statlearning.com/"],
    ["Google — Rules of Machine Learning (best practices)", "https://developers.google.com/machine-learning/guides/rules-of-ml"],
    ["scikit-learn — Common pitfalls & recommended practices", "https://scikit-learn.org/stable/common_pitfalls.html"]
  ],
  sources: [
    ["Hastie, Tibshirani & Friedman — The Elements of Statistical Learning", "https://hastie.su.domains/ElemStatLearn/"],
    ["Belkin et al. (2019) — Reconciling modern ML practice and the bias–variance trade-off (double descent)", "https://www.pnas.org/doi/10.1073/pnas.1903070116"],
    ["scikit-learn — Model evaluation user guide", "https://scikit-learn.org/stable/modules/model_evaluation.html"]
  ]
},

/* ======================================================================
   MODULE 2 — DAY 2
   ====================================================================== */
{
  id: "nn-backprop",
  day: "Day 2",
  track: "deep-learning",
  title: "Neural Networks & Backpropagation",
  hours: "6+ hrs",
  summary: "Derive a neural network from the ground up: why nonlinearities matter, how backpropagation is just the chain rule applied efficiently, and how autodiff turns that derivation into a training loop.",
  visualize: "visualize-neural-networks.html#backprop",
  objectives: [
    "Explain why stacking affine layers without nonlinearity collapses to a single linear map.",
    "Derive the backpropagation equations for a two-layer network via the chain rule.",
    "Implement forward and backward passes in NumPy and verify with a finite-difference gradient check.",
    "Connect the manual derivation to PyTorch autograd."
  ],
  lessons: [
    {
      title: "1. A network is a differentiable function composition",
      html: `
<p>A fully-connected layer maps input \\(x\\) to an affine transform followed by a nonlinear activation \\(\\phi\\):</p>
<p class="formula">\\( h = \\phi(Wx + b) \\)</p>
<p>Why the nonlinearity? Compose two affine maps and you get \\(W_2(W_1 x + b_1) + b_2 = (W_2 W_1)x + (W_2 b_1 + b_2)\\) — still affine. Without \\(\\phi\\), a hundred layers have the representational power of one. The nonlinearity is what lets depth build richer functions. Common choices: <strong>ReLU</strong> \\(\\max(0,z)\\) (cheap, non-saturating, the default), <strong>sigmoid</strong> and <strong>tanh</strong> (saturating, now mostly for gates/outputs), and <strong>GELU</strong> (smooth, standard in transformers).</p>
<p>The universal approximation theorem (Cybenko 1989; Hornik 1991) says a single hidden layer of sufficient width can approximate any continuous function on a compact set — but "can represent" is not "can learn efficiently." Depth, not width, is what makes learning practical.</p>`
    },
    {
      title: "2. Backpropagation is the chain rule, organized",
      html: `
<p>Training minimizes a loss \\(\\mathcal{L}\\) by gradient descent, which needs \\(\\partial \\mathcal{L}/\\partial W\\) for every weight. Backpropagation (Rumelhart, Hinton & Williams, 1986) computes these efficiently. Take a two-layer net: \\(z_1 = W_1 x + b_1,\\; a_1 = \\phi(z_1),\\; z_2 = W_2 a_1 + b_2,\\; \\hat y = z_2\\), with loss \\(\\mathcal{L}(\\hat y, y)\\).</p>
<p>The <strong>backward pass</strong> propagates the error signal \\(\\delta\\) from output to input:</p>
<p class="formula">\\( \\delta_2 = \\frac{\\partial \\mathcal{L}}{\\partial z_2}, \\qquad \\frac{\\partial \\mathcal{L}}{\\partial W_2} = \\delta_2\\, a_1^{\\top}, \\qquad \\delta_1 = (W_2^{\\top}\\delta_2)\\odot \\phi'(z_1), \\qquad \\frac{\\partial \\mathcal{L}}{\\partial W_1} = \\delta_1\\, x^{\\top} \\)</p>
<p>The key insight: each layer reuses the gradient flowing back from the layer above (\\(W_2^\\top \\delta_2\\)) and multiplies by its own local derivative (\\(\\phi'(z_1)\\)). This reuse is why backprop costs about the same as the forward pass, rather than being exponential.</p>`
    },
    {
      title: "3. Autodiff and the training loop",
      html: `
<p>You will almost never write these gradients by hand in practice — <strong>automatic differentiation</strong> does the bookkeeping. PyTorch builds a dynamic computation graph as the forward pass runs; calling <code>loss.backward()</code> walks it in reverse, applying the chain rule at each node and accumulating <code>.grad</code> on every parameter.</p>
<pre><code>import torch, torch.nn as nn

model = nn.Sequential(nn.Linear(4, 16), nn.ReLU(), nn.Linear(16, 1))
opt = torch.optim.Adam(model.parameters(), lr=1e-3)
loss_fn = nn.MSELoss()

for x, y in loader:            # one mini-batch
    opt.zero_grad()           # clear old gradients
    pred = model(x)           # forward: builds the graph
    loss = loss_fn(pred, y)
    loss.backward()           # backward: autodiff fills .grad
    opt.step()                # update: W <- W - lr * grad</code></pre>
<p>Understanding the manual derivation matters even though autograd hides it: tensor-shape bugs, exploding/vanishing gradients, and dead ReLUs all become obvious when you know what <code>.backward()</code> is actually doing.</p>`
    }
  ],
  playground: {
    title: "Backprop from scratch — learn XOR in NumPy",
    description: "A two-layer network implemented with hand-derived gradients, trained on XOR (the classic problem a single linear layer provably cannot solve). Watch the loss fall and predictions snap to 0/1.",
    code: `import numpy as np
rng = np.random.default_rng(1)

# XOR: not linearly separable — needs a hidden layer
X = np.array([[0,0],[0,1],[1,0],[1,1]], dtype=float)
y = np.array([[0],[1],[1],[0]], dtype=float)

def sigmoid(z): return 1/(1+np.exp(-z))

# init weights
W1 = rng.normal(0, 1, (2, 4)); b1 = np.zeros((1, 4))
W2 = rng.normal(0, 1, (4, 1)); b2 = np.zeros((1, 1))
lr = 0.5

for epoch in range(5000):
    # forward
    z1 = X @ W1 + b1; a1 = sigmoid(z1)
    z2 = a1 @ W2 + b2; yhat = sigmoid(z2)
    # backward (chain rule, binary cross-entropy + sigmoid)
    d2 = (yhat - y)                       # dL/dz2
    dW2 = a1.T @ d2; db2 = d2.sum(0, keepdims=True)
    d1 = (d2 @ W2.T) * a1 * (1 - a1)      # dL/dz1
    dW1 = X.T @ d1; db1 = d1.sum(0, keepdims=True)
    # update
    W2 -= lr*dW2; b2 -= lr*db2; W1 -= lr*dW1; b1 -= lr*db1
    if epoch % 1000 == 0:
        loss = -np.mean(y*np.log(yhat+1e-9)+(1-y)*np.log(1-yhat+1e-9))
        print(f"epoch {epoch:>4}  loss {loss:.4f}")

print("\\nlearned predictions:", yhat.ravel().round(2))
print("targets:            ", y.ravel())`
  },
  lab: {
    title: "From NumPy gradients to PyTorch autograd",
    context: "Use a small synthetic regression dataset before touching any large model.",
    steps: [
      "Implement a two-layer network's forward and backward pass in pure NumPy.",
      "Write a finite-difference gradient check: perturb one weight by ε, recompute loss, compare (L(w+ε)−L(w−ε))/2ε against your analytic gradient. They should match to ~1e-6.",
      "Reimplement the same network in PyTorch with nn.Module and confirm loss curves match.",
      "Break it on purpose: remove the nonlinearity and confirm the network can no longer fit a nonlinear target.",
      "Log train/val loss for three learning rates and describe what you observe."
    ],
    deliverable: "A notebook with the gradient-check output (analytic vs numerical), matched NumPy/PyTorch loss curves, and a short note on the learning-rate sweep."
  },
  assignment: {
    prompt: "Derive, by hand, the full backward pass for a two-layer scalar-output network with a ReLU hidden layer and MSE loss. Then confirm each gradient numerically.",
    rubric: [
      ["Derivation", "Chain rule and every intermediate (δ terms) are correct and clearly shown."],
      ["Implementation", "NumPy code matches the derivation; finite-difference check passes."],
      ["Diagnostics", "Shape/magnitude mismatches are investigated, not ignored."],
      ["Interpretation", "You explain what the gradient tells the optimizer to do."]
    ]
  },
  quiz: [
    { prompt: "Why are nonlinear activations required between affine layers?",
      options: ["They speed up training", "Without them, stacked affine layers collapse to a single affine map", "They guarantee no overfitting", "They remove the need for a loss function"],
      answer: 1,
      explanation: "Composition of linear maps is linear. The nonlinearity is what gives depth additional representational power." },
    { prompt: "What does backpropagation fundamentally compute?",
      options: ["The forward predictions", "Gradients of the loss w.r.t. every parameter, via the chain rule", "The optimal learning rate", "The validation accuracy"],
      answer: 1,
      explanation: "Backprop is the reverse-mode chain rule: it propagates ∂L/∂(·) from the loss back to each parameter efficiently by reusing upstream gradients." },
    { prompt: "A finite-difference gradient check is used to:",
      options: ["Train faster", "Numerically verify that your analytic/autodiff gradients are correct", "Choose the batch size", "Prevent overfitting"],
      answer: 1,
      explanation: "It compares a numerical estimate (L(w+ε)−L(w−ε))/2ε against the analytic gradient — a local sanity check for implementation bugs." },
    { prompt: "In the training loop, why call optimizer.zero_grad() each iteration?",
      options: ["To reset the weights", "PyTorch accumulates gradients by default; without clearing, batches would sum incorrectly", "To lower the learning rate", "To shuffle the data"],
      answer: 1,
      explanation: "Autograd accumulates into .grad. You must zero it each step or gradients from previous batches contaminate the current update." }
  ],
  readings: [
    ["Goodfellow, Bengio & Courville — Deep Learning, Ch. 6: Feedforward Networks (free)", "https://www.deeplearningbook.org/contents/mlp.html"],
    ["PyTorch — A Gentle Introduction to torch.autograd", "https://docs.pytorch.org/tutorials/beginner/blitz/autograd_tutorial.html"],
    ["Andrej Karpathy — Yes you should understand backprop", "https://karpathy.medium.com/yes-you-should-understand-backprop-e2f06eab496b"]
  ],
  sources: [
    ["Rumelhart, Hinton & Williams (1986) — Learning representations by back-propagating errors", "https://www.nature.com/articles/323533a0"],
    ["Cybenko (1989) — Approximation by superpositions of a sigmoidal function", "https://link.springer.com/article/10.1007/BF02551274"],
    ["Goodfellow, Bengio & Courville — Deep Learning (MIT Press)", "https://www.deeplearningbook.org/"]
  ]
},

/* ======================================================================
   MODULE 3 — DAY 3
   ====================================================================== */
{
  id: "training-deep-nets",
  day: "Day 3",
  track: "deep-learning",
  title: "Training Deep Networks: Optimization & Regularization",
  hours: "6+ hrs",
  summary: "Why deep networks are hard to train, and the toolkit that made them work: better optimizers (SGD, momentum, Adam), normalization, careful initialization, and regularization that actually generalizes.",
  visualize: "visualize-neural-networks.html#trainlab",
  objectives: [
    "Explain vanishing/exploding gradients and how initialization and normalization address them.",
    "Compare SGD, momentum, RMSProp, and Adam, and reason about learning-rate schedules.",
    "Apply regularization — weight decay, dropout, early stopping, data augmentation — and know what each targets.",
    "Read learning curves to diagnose optimization vs. generalization failures."
  ],
  lessons: [
    {
      title: "1. Optimizers: from SGD to Adam",
      html: `
<p>Plain <strong>stochastic gradient descent</strong> updates \\(W \\leftarrow W - \\eta\\, g\\) using the gradient \\(g\\) on a mini-batch. Mini-batches trade gradient accuracy for speed and add helpful noise. Two problems: it's slow in ravines (oscillates across steep directions) and sensitive to the learning rate \\(\\eta\\).</p>
<p><strong>Momentum</strong> accumulates a velocity \\(v \\leftarrow \\beta v + g\\), then \\(W \\leftarrow W - \\eta v\\), damping oscillation and accelerating along consistent directions. <strong>RMSProp</strong> scales each coordinate by a running estimate of its squared gradient, adapting the step size per parameter. <strong>Adam</strong> (Kingma & Ba, 2015) combines both — momentum on the gradient and on its square:</p>
<p class="formula">\\( m_t = \\beta_1 m_{t-1} + (1-\\beta_1)g_t, \\quad v_t = \\beta_2 v_{t-1} + (1-\\beta_2)g_t^2, \\quad W_t = W_{t-1} - \\eta\\,\\frac{\\hat m_t}{\\sqrt{\\hat v_t}+\\epsilon} \\)</p>
<p>Adam (and AdamW, its weight-decay-correct variant) is the default for most deep learning. Learning-rate <strong>schedules</strong> — warmup then cosine decay — matter as much as the optimizer, especially for transformers.</p>`
    },
    {
      title: "2. Initialization & normalization",
      html: `
<p>Deep networks suffer <strong>vanishing/exploding gradients</strong>: repeated multiplication by weight matrices in backprop shrinks or blows up the signal. Two fixes made deep learning practical.</p>
<p><strong>Initialization</strong> sets weights so activations and gradients keep a stable variance across layers. Xavier/Glorot init suits tanh/sigmoid; <strong>He initialization</strong> (He et al., 2015) suits ReLU, scaling variance by \\(2/n_{\\text{in}}\\).</p>
<p><strong>Batch Normalization</strong> (Ioffe & Szegedy, 2015) normalizes each layer's pre-activations to zero mean and unit variance per mini-batch, then rescales with learned parameters. It smooths the loss landscape, permits higher learning rates, and acts as a mild regularizer. <strong>Layer Normalization</strong> normalizes across features within one example instead of across the batch — it's the standard in transformers and any setting with small or variable batch sizes.</p>`
    },
    {
      title: "3. Regularization that generalizes",
      html: `
<p>Deep nets can memorize random labels (Zhang et al., 2017), so controlling generalization is essential. The toolkit:</p>
<p><strong>Weight decay (L2)</strong> penalizes large weights, pulling the model toward simpler functions — implemented correctly as AdamW. <strong>Dropout</strong> (Srivastava et al., 2014) randomly zeros a fraction of activations each step, preventing co-adaptation and approximating an ensemble; disable it at inference. <strong>Early stopping</strong> halts training when validation loss stops improving — free regularization. <strong>Data augmentation</strong> (crops, flips, noise, mixup) expands the effective dataset and encodes invariances you care about.</p>
<p>These all target <em>variance</em>. If your training loss itself won't go down, you have an optimization or capacity problem, and regularization is the wrong tool — you need a bigger model, a better learning rate, or to fix a bug.</p>`
    },
    {
      title: "4. Reading learning curves",
      html: `
<p>Diagnose before you tweak. Plot training and validation loss together:</p>
<ul>
<li><strong>Both high, close together</strong> → underfitting / optimization problem. Train longer, raise capacity, tune the learning rate.</li>
<li><strong>Train low, val much higher and rising</strong> → overfitting. Add regularization or data, or stop earlier.</li>
<li><strong>Train loss not decreasing at all</strong> → bug, bad learning rate, or dead units. Check data, shapes, and gradient magnitudes before anything else.</li>
<li><strong>Loss spikes to NaN</strong> → exploding gradients or too-high learning rate. Clip gradients, lower \\(\\eta\\), check for divide-by-zero.</li>
</ul>
<p>Change one thing at a time and re-read the curves. Random hyperparameter churn wastes days; disciplined diagnosis saves them.</p>`
    }
  ],
  playground: {
    title: "Optimizers race on a hard surface",
    description: "Compare plain gradient descent, momentum, and Adam minimizing the Rosenbrock function (a curved ravine that punishes naive descent). Count the steps each takes to reach the valley.",
    code: `import numpy as np

# Rosenbrock: min at (1,1); the narrow curved valley trips up plain GD
def f(p): x,y = p; return (1-x)**2 + 100*(y-x**2)**2
def grad(p):
    x,y = p
    return np.array([-2*(1-x) - 400*x*(y-x**2), 200*(y-x**2)])

def run(opt, steps=2000, lr=1e-3):
    p = np.array([-1.5, 1.5]); m = np.zeros(2); v = np.zeros(2); b1,b2 = .9,.999
    for t in range(1, steps+1):
        g = grad(p)
        if opt == "gd":
            p = p - lr*g
        elif opt == "momentum":
            m = 0.9*m + g; p = p - lr*m
        elif opt == "adam":
            m = b1*m+(1-b1)*g; v = b2*v+(1-b2)*g*g
            mh = m/(1-b1**t); vh = v/(1-b2**t)
            p = p - (lr*20)*mh/(np.sqrt(vh)+1e-8)
        if f(p) < 1e-3:
            return t, f(p)
    return steps, f(p)

for opt in ["gd", "momentum", "adam"]:
    steps, val = run(opt)
    reached = "reached valley" if val < 1e-3 else "still far"
    print(f"{opt:>9}: {steps:>4} steps, f={val:.2e}  ({reached})")`
  },
  lab: {
    title: "Ablation study on a small image classifier",
    context: "Train a small CNN or MLP on FashionMNIST or CIFAR-10 (a subset is fine).",
    steps: [
      "Establish a baseline with SGD, no regularization. Record final train/val accuracy and the gap.",
      "Swap SGD → Adam, then add a cosine learning-rate schedule. Measure the effect on convergence speed.",
      "Add BatchNorm. Then add dropout. Then add data augmentation. Log each change's effect on the train/val gap.",
      "Deliberately overfit (tiny dataset, no regularization) to confirm you can, then regularize it back.",
      "Produce one figure overlaying learning curves for baseline vs. best configuration."
    ],
    deliverable: "An ablation table (each technique's effect on val accuracy and the train/val gap) plus the overlaid learning-curve figure and a paragraph of interpretation."
  },
  assignment: {
    prompt: "Given three learning-curve plots (provided or self-generated), diagnose each as underfitting, overfitting, or an optimization failure, and prescribe the single most appropriate fix for each with justification.",
    rubric: [
      ["Diagnosis", "Each curve is classified correctly using the train/val relationship."],
      ["Prescription", "The recommended fix targets the actual failure mode (variance vs bias vs optimization)."],
      ["Reasoning", "You explain why other plausible fixes are wrong for that curve."],
      ["Evidence", "Claims reference specific features of the curves, not vibes."]
    ]
  },
  quiz: [
    { prompt: "Adam combines which two ideas?",
      options: ["Dropout and weight decay", "Momentum on the gradient and per-parameter adaptive scaling by squared-gradient", "BatchNorm and LayerNorm", "Early stopping and augmentation"],
      answer: 1,
      explanation: "Adam maintains a first moment (momentum) and a second moment (like RMSProp) of the gradient, using both to form an adaptive, per-parameter step." },
    { prompt: "Dropout is disabled at inference time because:",
      options: ["It would slow prediction", "At test time you want the full, deterministic network; dropout is a training-time regularizer approximating an ensemble", "It causes NaNs", "It only works on images"],
      answer: 1,
      explanation: "Dropout randomly zeros activations during training to prevent co-adaptation. At inference you use all units (scaled appropriately) for a stable prediction." },
    { prompt: "Training loss refuses to decrease at all. The FIRST thing to suspect is:",
      options: ["Not enough regularization", "A bug, bad learning rate, or dead units — an optimization problem, not a generalization one", "Too much data", "The test set is too small"],
      answer: 1,
      explanation: "If the model can't even fit the training data, it's an optimization/capacity/bug issue. Regularization (which fights overfitting) is the wrong tool here." },
    { prompt: "LayerNorm is preferred over BatchNorm in transformers mainly because:",
      options: ["It is faster on GPUs", "It normalizes within a single example across features, so it doesn't depend on batch statistics", "It removes the need for attention", "It only works on text"],
      answer: 1,
      explanation: "LayerNorm's per-example normalization is stable regardless of batch size and sequence structure, which suits transformers and small/variable batches." }
  ],
  readings: [
    ["Goodfellow, Bengio & Courville — Deep Learning, Ch. 8: Optimization (free)", "https://www.deeplearningbook.org/contents/optimization.html"],
    ["PyTorch — Optimizing model parameters (official tutorial)", "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"],
    ["CS231n — Neural Networks III: optimization, regularization", "https://cs231n.github.io/neural-networks-3/"]
  ],
  sources: [
    ["Kingma & Ba (2015) — Adam: A Method for Stochastic Optimization", "https://arxiv.org/abs/1412.6980"],
    ["Ioffe & Szegedy (2015) — Batch Normalization", "https://arxiv.org/abs/1502.03167"],
    ["Srivastava et al. (2014) — Dropout", "https://jmlr.org/papers/v15/srivastava14a.html"],
    ["He et al. (2015) — Delving Deep into Rectifiers (He initialization)", "https://arxiv.org/abs/1502.01852"]
  ]
},

/* ======================================================================
   MODULE 4 — DAY 4
   ====================================================================== */
{
  id: "cnns-vision",
  day: "Day 4",
  track: "deep-learning",
  title: "Convolutional Networks & Computer Vision",
  hours: "6+ hrs",
  summary: "How convolution encodes the right inductive bias for images, how CNN architectures evolved from LeNet to ResNet, and why residual connections unlocked very deep networks.",
  visualize: "visualize-cnns.html#conv",
  objectives: [
    "Explain convolution, parameter sharing, and translation equivariance as an inductive bias for images.",
    "Compute output shapes from kernel size, stride, and padding, and reason about receptive fields.",
    "Trace the architectural lineage: LeNet → AlexNet → VGG → ResNet, and why residuals matter.",
    "Apply pooling, batch norm, and modern training tricks to a real vision task."
  ],
  lessons: [
    {
      title: "1. Convolution as an inductive bias",
      html: `
<p>A fully-connected layer on a 224×224×3 image would need ~150k weights <em>per neuron</em> and ignores spatial structure entirely. Convolution encodes three assumptions that are true of natural images:</p>
<ul>
<li><strong>Locality</strong>: pixels near each other are related, so filters look at small patches.</li>
<li><strong>Parameter sharing</strong>: the same filter slides across the whole image, so an edge detector learned in one corner works everywhere — drastically fewer parameters.</li>
<li><strong>Translation equivariance</strong>: shift the input, the feature map shifts the same way. A cat is a cat wherever it appears.</li>
</ul>
<p>A convolution layer convolves learnable kernels over the input to produce feature maps; stacking them builds a hierarchy — early layers detect edges and textures, deeper layers detect parts and objects. This inductive bias is why CNNs need far less data than fully-connected nets to reach the same vision performance.</p>`
    },
    {
      title: "2. Shapes, stride, padding, receptive fields",
      html: `
<p>For an input of spatial size \\(W\\), kernel \\(K\\), padding \\(P\\), stride \\(S\\), the output size is:</p>
<p class="formula">\\( W_{\\text{out}} = \\left\\lfloor \\frac{W - K + 2P}{S} \\right\\rfloor + 1 \\)</p>
<p>"Same" padding keeps spatial size fixed (\\(P=(K-1)/2\\) for stride 1); stride > 1 downsamples. <strong>Pooling</strong> (max or average over a window) further downsamples and adds a little translation invariance. The <strong>receptive field</strong> — how much of the input a given deep neuron "sees" — grows with depth, stride, and kernel size; deep networks see global context even though each layer is local.</p>
<p>Channels are the third dimension: a conv layer maps \\(C_{\\text{in}}\\) input channels to \\(C_{\\text{out}}\\) output channels, with a kernel of shape \\(K\\times K\\times C_{\\text{in}}\\) per output channel. Getting shapes right is most of the battle when building CNNs.</p>`
    },
    {
      title: "3. The architecture lineage & residual connections",
      html: `
<p><strong>LeNet-5</strong> (LeCun, 1998) established the conv→pool→FC template on digits. <strong>AlexNet</strong> (Krizhevsky et al., 2012) won ImageNet with ReLU, dropout, and GPUs, igniting the deep learning era. <strong>VGG</strong> (2014) showed depth with small 3×3 filters. But naively stacking more layers made accuracy <em>worse</em> — a degradation problem, not overfitting.</p>
<p><strong>ResNet</strong> (He et al., 2015) solved it with the <strong>residual connection</strong>: instead of learning \\(H(x)\\) directly, a block learns the residual \\(F(x)\\) and outputs \\(F(x) + x\\).</p>
<p class="formula">\\( y = F(x, \\{W_i\\}) + x \\)</p>
<p>The skip connection gives gradients a direct path backward (fighting vanishing gradients) and lets a block default to the identity if it has nothing useful to add. This unlocked networks 50, 101, 152 layers deep and is now a near-universal building block — including inside transformers.</p>`
    }
  ],
  playground: {
    title: "Convolution & edge detection by hand",
    description: "Apply a Sobel edge-detection kernel to a small synthetic image using nothing but NumPy, and see the feature map light up on the boundary. This is exactly what a CNN's first layer learns to do.",
    code: `import numpy as np

# A 8x8 image: left half dark, right half bright (a vertical edge)
img = np.zeros((8, 8))
img[:, 4:] = 1.0
print("input image:")
for row in img: print(" ".join(f"{v:.0f}" for v in row))

# Sobel vertical-edge kernel
kernel = np.array([[-1, 0, 1],
                   [-2, 0, 2],
                   [-1, 0, 1]], dtype=float)

def conv2d(x, k):
    kh, kw = k.shape
    H, W = x.shape
    out = np.zeros((H-kh+1, W-kw+1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]):
            out[i, j] = np.sum(x[i:i+kh, j:j+kw] * k)
    return out

feat = conv2d(img, kernel)
print("\\nfeature map (strong response = edge detected):")
for row in feat: print(" ".join(f"{v:>5.1f}" for v in row))
print("\\nThe column of large values marks the vertical edge —")
print("one learnable filter, applied everywhere (parameter sharing).")`
  },
  lab: {
    title: "Train and interpret a CNN",
    context: "Use CIFAR-10 or FashionMNIST in PyTorch.",
    steps: [
      "Build a small CNN (3 conv blocks + FC head). Print and verify the tensor shape after each layer.",
      "Train to a reasonable accuracy with Adam + augmentation. Track train/val curves.",
      "Fine-tune a pretrained ResNet-18 (torchvision) on the same data and compare accuracy and training time.",
      "Visualize what the first conv layer learned (plot its filters) and a few feature maps for one image.",
      "Build a confusion matrix and inspect the most-confused class pairs."
    ],
    deliverable: "A comparison of scratch-CNN vs fine-tuned ResNet (accuracy, epochs), first-layer filter visualizations, and a confusion-matrix analysis."
  },
  assignment: {
    prompt: "For a given CNN architecture spec, compute by hand the output shape and parameter count of every layer, then explain where the receptive field first covers the whole input.",
    rubric: [
      ["Shape math", "Output sizes computed correctly with the stride/padding formula at every layer."],
      ["Parameters", "Parameter counts (including channels and bias) are correct."],
      ["Receptive field", "Correctly identifies where/why global context emerges."],
      ["Insight", "Explains the design trade-offs (downsampling vs. detail retention)."]
    ]
  },
  quiz: [
    { prompt: "Parameter sharing in convolution means:",
      options: ["Every neuron has its own weights", "The same filter is applied across all spatial positions, drastically reducing parameters", "Weights are shared between train and test", "The network shares parameters with a pretrained model"],
      answer: 1,
      explanation: "A single filter slides across the entire input, so a feature detector learned once works everywhere — far fewer parameters than fully-connected and it encodes translation equivariance." },
    { prompt: "Input width 32, kernel 5, padding 0, stride 1. Output width?",
      options: ["32", "28", "27", "16"],
      answer: 1,
      explanation: "(32 − 5 + 0)/1 + 1 = 28. Without padding, a 5×5 kernel trims 4 pixels off the width." },
    { prompt: "The residual connection y = F(x) + x helps primarily by:",
      options: ["Reducing the number of parameters", "Giving gradients a direct path backward and letting blocks default to identity, enabling very deep nets", "Replacing convolution", "Removing the need for normalization"],
      answer: 1,
      explanation: "Skip connections fight vanishing gradients and solve the degradation problem, which is what let ResNets go 100+ layers deep." },
    { prompt: "Why do CNNs need less data than fully-connected nets for vision?",
      options: ["They have more parameters", "Their inductive biases (locality, parameter sharing, translation equivariance) match the structure of images", "They don't use gradients", "They memorize the training set"],
      answer: 1,
      explanation: "The architecture bakes in true properties of images, so the network doesn't have to learn them from scratch — a better bias means less data needed." }
  ],
  readings: [
    ["Stanford CS231n — Convolutional Neural Networks (course notes)", "https://cs231n.github.io/convolutional-networks/"],
    ["PyTorch — Training a classifier (CIFAR-10 tutorial)", "https://docs.pytorch.org/tutorials/beginner/blitz/cifar10_tutorial.html"],
    ["torchvision — Models and pretrained weights", "https://docs.pytorch.org/vision/stable/models.html"]
  ],
  sources: [
    ["He et al. (2015) — Deep Residual Learning for Image Recognition (ResNet)", "https://arxiv.org/abs/1512.03385"],
    ["Krizhevsky, Sutskever & Hinton (2012) — ImageNet Classification with Deep CNNs (AlexNet)", "https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html"],
    ["LeCun et al. (1998) — Gradient-Based Learning Applied to Document Recognition (LeNet)", "http://yann.lecun.com/exdb/publis/pdf/lecun-98.pdf"]
  ]
},

/* ======================================================================
   MODULE 5 — DAY 5
   ====================================================================== */
{
  id: "sequences-transformers",
  day: "Day 5",
  track: "deep-learning",
  title: "Sequence Models: RNNs, Attention & Transformers",
  hours: "6+ hrs",
  summary: "From RNNs and their gradient problems, to the attention mechanism, to the Transformer — the architecture behind modern NLP, foundation models, and much of what follows in this course.",
  visualize: "visualize-transformers.html#attention",
  objectives: [
    "Explain why RNNs struggle with long-range dependencies (vanishing gradients) and how LSTMs/GRUs help.",
    "Derive scaled dot-product attention and multi-head attention.",
    "Describe the full Transformer block: attention, feed-forward, residuals, layer norm, positional encoding.",
    "Articulate why Transformers parallelize where RNNs cannot, and what that unlocked."
  ],
  lessons: [
    {
      title: "1. RNNs and the long-range problem",
      html: `
<p>A recurrent network processes a sequence one step at a time, carrying a hidden state \\(h_t = \\phi(W_h h_{t-1} + W_x x_t + b)\\). In principle \\(h_t\\) summarizes everything seen so far. In practice, backpropagation-through-time multiplies gradients by \\(W_h\\) repeatedly, so they <strong>vanish</strong> (long-range signal lost) or <strong>explode</strong> — the same problem as depth, now across time.</p>
<p><strong>LSTMs</strong> (Hochretier & Schmidhuber, 1997) and <strong>GRUs</strong> add gated memory cells with an additive path for the cell state, letting gradients flow across many steps. They powered a decade of sequence modeling. But two limits remained: they process strictly sequentially (no parallelism over time), and even gated memory struggles past a few hundred steps.</p>`
    },
    {
      title: "2. Attention: the core idea",
      html: `
<p>Attention lets each position look directly at every other position, with no distance penalty. Each token emits a <strong>query</strong>, a <strong>key</strong>, and a <strong>value</strong>. The output for a query is a weighted average of values, where weights come from query–key similarity:</p>
<p class="formula">\\( \\text{Attention}(Q,K,V) = \\text{softmax}\\!\\left(\\frac{QK^{\\top}}{\\sqrt{d_k}}\\right)V \\)</p>
<p>The \\(\\sqrt{d_k}\\) scaling keeps the dot products from growing large and saturating the softmax. Because any position can attend to any other in one step, long-range dependencies cost the same as short ones — the thing RNNs could never do cheaply.</p>
<p><strong>Multi-head attention</strong> runs several attention operations in parallel with different learned projections, letting the model attend to different relationship types (syntax, coreference, position) simultaneously, then concatenates them.</p>`
    },
    {
      title: "3. The Transformer block",
      html: `
<p>The Transformer (Vaswani et al., 2017, "Attention Is All You Need") drops recurrence entirely. A block is: multi-head <strong>self-attention</strong> → add &amp; layer-norm → position-wise <strong>feed-forward network</strong> → add &amp; layer-norm, with <strong>residual connections</strong> around each sub-layer.</p>
<pre><code>x = x + MultiHeadAttention(LayerNorm(x))   # attention sub-layer
x = x + FeedForward(LayerNorm(x))          # MLP sub-layer</code></pre>
<p>Because attention is order-agnostic, the model injects <strong>positional encodings</strong> (sinusoidal or learned) so it knows token order. Stacking these blocks gives GPT-style decoders (causal masking, next-token prediction), BERT-style encoders (bidirectional), and encoder–decoder models for translation.</p>`
    },
    {
      title: "4. Why this changed everything",
      html: `
<p>Two properties made Transformers dominant. First, <strong>parallelism</strong>: self-attention processes all positions at once, so training uses modern accelerators fully — RNNs are stuck processing step by step. Second, <strong>scalability</strong>: performance improves predictably with model size, data, and compute (the "scaling laws," Kaplan et al., 2020), which is exactly why we now have large foundation models.</p>
<p>This is also the architecture behind the time-series foundation models you'll meet in Module 9 (Chronos, TimesFM, Moirai) and the LLMs you'll build with in Module 11. Understanding the Transformer block is a load-bearing concept for the rest of this course.</p>`
    }
  ],
  playground: {
    title: "Self-attention in NumPy",
    description: "Implement scaled dot-product attention from scratch and watch which tokens attend to which. This is the exact computation inside every Transformer, GPT, and modern foundation model.",
    code: `import numpy as np

def softmax(x):
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

# 4 tokens, embedding dim 6 (toy). Q,K,V come from learned projections;
# here we use random ones to show the mechanism.
rng = np.random.default_rng(0)
tokens = ["The", "cat", "sat", "down"]
X = rng.normal(0, 1, (4, 6))

d_k = 6
Wq, Wk, Wv = [rng.normal(0, 1, (6, 6)) for _ in range(3)]
Q, K, V = X @ Wq, X @ Wk, X @ Wv

scores = (Q @ K.T) / np.sqrt(d_k)      # similarity, scaled
weights = softmax(scores)               # attention distribution
out = weights @ V                        # weighted sum of values

print("attention weights (row = query token, col = attended token):\\n")
print("        " + "  ".join(f"{t:>5}" for t in tokens))
for i, t in enumerate(tokens):
    print(f"{t:>6}  " + "  ".join(f"{w:>5.2f}" for w in weights[i]))
print("\\nEach row sums to 1: every token distributes attention over all")
print("tokens in ONE step — no distance penalty, fully parallel.")`
  },
  lab: {
    title: "Build a Transformer block and a tiny language model",
    context: "PyTorch. Start from scratch, then compare to a pretrained model.",
    steps: [
      "Implement scaled dot-product attention and multi-head attention as nn.Modules; unit-test output shapes.",
      "Assemble a full Transformer block (attention + FFN + residual + layernorm + positional encoding).",
      "Train a character-level language model on a small text corpus; sample generated text as it learns.",
      "Load a pretrained model from Hugging Face transformers and compare its generations to your tiny model.",
      "Visualize attention weights for one input sentence and interpret at least one head."
    ],
    deliverable: "A working Transformer block (shape-tested), a trained char-LM with sampled text, and an attention-weight visualization with interpretation."
  },
  assignment: {
    prompt: "Explain, with the attention equation, why Transformers handle long-range dependencies better than RNNs and why they parallelize better. Then describe one concrete limitation of self-attention and how it's addressed.",
    rubric: [
      ["Mechanism", "Correctly uses the scaled dot-product attention equation in the explanation."],
      ["Comparison", "Contrasts sequential RNN computation with parallel attention accurately."],
      ["Limitation", "Names a real limit (e.g., O(n²) cost in sequence length) and a real mitigation."],
      ["Clarity", "A knowledgeable peer could follow the argument without prior context."]
    ]
  },
  quiz: [
    { prompt: "In scaled dot-product attention, what is the √dₖ term for?",
      options: ["To speed up matrix multiplication", "To prevent dot products from growing large and saturating the softmax", "To add positional information", "To reduce the number of heads"],
      answer: 1,
      explanation: "Large dₖ makes QKᵀ dot products large in magnitude, pushing softmax into saturated regions with tiny gradients. Dividing by √dₖ keeps them well-scaled." },
    { prompt: "The core advantage of self-attention over an RNN for long sequences is:",
      options: ["It uses fewer parameters", "Any position can attend to any other in a single step, with no distance penalty, and it parallelizes", "It never overfits", "It doesn't need training"],
      answer: 1,
      explanation: "RNNs pass information step-by-step (sequential, distance-penalized). Attention connects all positions directly in one parallel operation." },
    { prompt: "Why do Transformers need positional encodings?",
      options: ["To reduce parameters", "Self-attention is order-agnostic, so position must be injected explicitly", "To prevent overfitting", "To enable dropout"],
      answer: 1,
      explanation: "Attention treats the input as a set — permuting tokens gives the same result. Positional encodings restore the sense of order." },
    { prompt: "Multi-head attention exists so that the model can:",
      options: ["Train faster on one GPU", "Attend to different types of relationships in parallel with separate learned projections", "Avoid using softmax", "Replace the feed-forward network"],
      answer: 1,
      explanation: "Each head has its own Q/K/V projections and can specialize (e.g., one on syntax, one on coreference); their outputs are concatenated." }
  ],
  readings: [
    ["Vaswani et al. (2017) — Attention Is All You Need", "https://arxiv.org/abs/1706.03762"],
    ["Jay Alammar — The Illustrated Transformer", "https://jalammar.github.io/illustrated-transformer/"],
    ["Andrej Karpathy — Let's build GPT: from scratch, in code", "https://www.youtube.com/watch?v=kCc8FmEb1nY"]
  ],
  sources: [
    ["Vaswani et al. (2017) — Attention Is All You Need", "https://arxiv.org/abs/1706.03762"],
    ["Hochreiter & Schmidhuber (1997) — Long Short-Term Memory", "https://www.bioinf.jku.at/publications/older/2604.pdf"],
    ["Kaplan et al. (2020) — Scaling Laws for Neural Language Models", "https://arxiv.org/abs/2001.08361"]
  ]
},

/* ======================================================================
   MODULE 6 — DAY 6
   ====================================================================== */
{
  id: "transfer-learning-capstone",
  day: "Day 6",
  track: "deep-learning",
  title: "Transfer Learning & Deep Learning Mini-Capstone",
  hours: "6+ hrs",
  summary: "The most practical deep learning skill: adapting large pretrained models to your task with limited data and compute — fine-tuning, feature extraction, and parameter-efficient methods like LoRA.",
  objectives: [
    "Explain transfer learning and when feature extraction beats full fine-tuning.",
    "Apply parameter-efficient fine-tuning (LoRA/adapters) and understand the memory trade-offs.",
    "Ship an end-to-end deep learning mini-project: data → model → evaluation → error analysis.",
    "Write a model card documenting intended use, data, metrics, and limitations."
  ],
  lessons: [
    {
      title: "1. Transfer learning: reuse representations",
      html: `
<p>Training a large model from scratch needs enormous data and compute. Transfer learning sidesteps this: a model pretrained on a huge corpus (ImageNet for vision, web text for language) has already learned general-purpose features. You adapt it to your task.</p>
<p>Two regimes: <strong>feature extraction</strong> freezes the pretrained backbone and trains only a new head — fast, low-data, low-risk of overfitting, ideal when your data is small or similar to the pretraining domain. <strong>Fine-tuning</strong> unfreezes some or all layers and continues training on your data — more powerful when you have more data or a domain shift, but needs a smaller learning rate to avoid destroying the pretrained weights (catastrophic forgetting).</p>
<p>Rule of thumb: small data + similar domain → feature extraction; larger data or different domain → fine-tune, often with discriminative learning rates (smaller for early layers).</p>`
    },
    {
      title: "2. Parameter-efficient fine-tuning (LoRA)",
      html: `
<p>Fully fine-tuning a billion-parameter model means storing gradients and optimizer state for every weight — often impossible on a single GPU. <strong>LoRA</strong> (Hu et al., 2021) freezes the pretrained weights \\(W\\) and learns a low-rank update:</p>
<p class="formula">\\( W' = W + \\Delta W = W + BA, \\quad B \\in \\mathbb{R}^{d\\times r},\\; A \\in \\mathbb{R}^{r\\times k},\\; r \\ll d,k \\)</p>
<p>Only \\(A\\) and \\(B\\) (a tiny fraction of parameters, often <1%) are trained. This slashes memory and lets you keep many task-specific adapters for one base model. It's the workhorse of modern LLM customization, and the same idea (adapters, prefix tuning) generalizes across architectures. You'll use this vocabulary again in Module 11.</p>`
    },
    {
      title: "3. Shipping and documenting a model",
      html: `
<p>A finished deep learning project isn't a notebook that runs once — it's a reproducible pipeline plus honest documentation. Two artifacts matter:</p>
<p><strong>Error analysis</strong>: don't stop at an aggregate metric. Slice performance by class and subgroup, inspect the worst mistakes, and categorize failure modes. This is where you learn whether the model is actually usable and where it will hurt someone.</p>
<p><strong>Model card</strong> (Mitchell et al., 2019): a short document stating intended use, training data and its biases, evaluation results (including by subgroup), and known limitations. It forces you to state what the model should and shouldn't be trusted for — the difference between a demo and a deployable system.</p>`
    }
  ],
  playground: {
    title: "Feature extraction vs. training from scratch",
    description: "A simulation of the core transfer-learning result: with few labeled examples, reusing pretrained features crushes training from scratch. Uses sklearn on a small sample to make the point concretely.",
    code: `import numpy as np
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.decomposition import PCA
from sklearn.model_selection import train_test_split

# Simulate: "pretrained features" = PCA basis learned on lots of unlabeled
# data; "from scratch" = raw pixels with only a few labels.
X, y = load_digits(return_X_y=True)
X = X / 16.0

# Pretend we have a big pool of UNLABELED data to learn features from
X_pool, X_task, _, y_task = train_test_split(X, y, test_size=0.15, random_state=0)
pca = PCA(n_components=30).fit(X_pool)   # "pretraining" — no labels used

for n_labels in [20, 50, 200]:
    Xtr, Xte, ytr, yte = train_test_split(X_task, y_task, train_size=n_labels, random_state=1)
    # from scratch: raw pixels
    scratch = LogisticRegression(max_iter=2000).fit(Xtr, ytr).score(Xte, yte)
    # transfer: reuse pretrained PCA features
    transfer = LogisticRegression(max_iter=2000).fit(pca.transform(Xtr), ytr).score(pca.transform(Xte), yte)
    print(f"{n_labels:>3} labels | from scratch: {scratch:.3f} | transfer: {transfer:.3f}")

print("\\nWith few labels, reused representations win. The gap shrinks")
print("as labeled data grows — exactly the transfer-learning trade-off.")`
  },
  lab: {
    title: "Deep learning mini-capstone",
    context: "Pick one task: image classification, text classification, or audio — your choice.",
    steps: [
      "Frame the problem: dataset, target, baseline, primary metric. Establish the baseline number first.",
      "Fine-tune a pretrained model (torchvision or Hugging Face). Try both feature extraction and full fine-tuning; compare.",
      "Run a real error analysis: per-class metrics, confusion matrix, and inspection of the 10 worst errors.",
      "Write a model card: intended use, data, metrics (including by subgroup), and limitations.",
      "Package the inference code as a single callable function you can reuse in the Module 10 backend."
    ],
    deliverable: "A trained model beating your baseline, an error-analysis report, a model card, and a clean predict() function ready to serve."
  },
  assignment: {
    prompt: "For your mini-capstone, write a 500-word decision memo justifying feature extraction vs. full fine-tuning for your specific data budget and domain, citing evidence from your own experiments.",
    rubric: [
      ["Decision", "Choice is justified by data size and domain similarity, with numbers."],
      ["Evidence", "References your own comparison results, not general claims."],
      ["Trade-offs", "Acknowledges compute/overfitting/forgetting risks."],
      ["Documentation", "Model card is complete and honest about limitations."]
    ]
  },
  quiz: [
    { prompt: "You have 300 labeled images in a domain similar to ImageNet. The best first move is usually:",
      options: ["Train a large CNN from scratch", "Feature extraction: freeze a pretrained backbone, train only a new head", "Skip deep learning entirely", "Full fine-tune every layer with a high learning rate"],
      answer: 1,
      explanation: "With little data in a similar domain, freezing the backbone and training a small head reuses strong features and avoids overfitting." },
    { prompt: "LoRA reduces fine-tuning cost by:",
      options: ["Deleting most of the pretrained weights", "Freezing pretrained weights and learning a small low-rank update BA instead", "Using a larger learning rate", "Training only on the test set"],
      answer: 1,
      explanation: "LoRA keeps W frozen and learns a low-rank ΔW = BA with r ≪ dimensions, training <1% of parameters and slashing memory." },
    { prompt: "When fully fine-tuning a pretrained model, you use a SMALL learning rate to:",
      options: ["Train faster", "Avoid catastrophically overwriting the useful pretrained representations", "Increase the batch size", "Disable dropout"],
      answer: 1,
      explanation: "A large learning rate can destroy the pretrained weights (catastrophic forgetting). Small steps adapt gently while preserving learned features." },
    { prompt: "A model card primarily exists to:",
      options: ["Improve accuracy", "Document intended use, data, metrics (incl. subgroups), and limitations for responsible use", "Speed up inference", "Replace error analysis"],
      answer: 1,
      explanation: "Model cards make a model's appropriate use and known limitations explicit — the line between a demo and a system you can deploy responsibly." }
  ],
  readings: [
    ["PyTorch — Transfer Learning for Computer Vision (official tutorial)", "https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html"],
    ["Hugging Face — PEFT (LoRA and friends) documentation", "https://huggingface.co/docs/peft/index"],
    ["Hugging Face — Fine-tuning a pretrained model", "https://huggingface.co/docs/transformers/training"]
  ],
  sources: [
    ["Hu et al. (2021) — LoRA: Low-Rank Adaptation of Large Language Models", "https://arxiv.org/abs/2106.09685"],
    ["Yosinski et al. (2014) — How transferable are features in deep neural networks?", "https://arxiv.org/abs/1411.1792"],
    ["Mitchell et al. (2019) — Model Cards for Model Reporting", "https://arxiv.org/abs/1810.03993"]
  ]
},

/* ======================================================================
   MODULE 7 — DAY 7
   ====================================================================== */
{
  id: "ts-foundations",
  day: "Day 7",
  track: "time-series",
  title: "Time Series Foundations & Classical Models",
  hours: "6+ hrs",
  summary: "The statistical bedrock of forecasting: decomposition, stationarity, autocorrelation, and the classical ARIMA/ETS models that remain strong, interpretable baselines you must beat.",
  visualize: "visualize-time-series.html#acfpacf",
  objectives: [
    "Decompose a series into trend, seasonality, and residual, and choose additive vs. multiplicative.",
    "Define and test stationarity; apply differencing and transformations to achieve it.",
    "Read ACF/PACF plots to identify AR and MA orders.",
    "Fit and evaluate ARIMA and ETS with proper time-aware validation."
  ],
  lessons: [
    {
      title: "1. Decomposition & the shape of a series",
      html: `
<p>A time series is data indexed by time, and its defining feature is that observations are <em>not</em> independent — order carries information. The classical view decomposes a series into components:</p>
<p class="formula">\\( y_t = T_t + S_t + R_t \\quad\\text{(additive)} \\qquad y_t = T_t \\times S_t \\times R_t \\quad\\text{(multiplicative)} \\)</p>
<p>where \\(T_t\\) is the <strong>trend</strong> (long-term direction), \\(S_t\\) is <strong>seasonality</strong> (fixed-period cycles — daily, weekly, yearly), and \\(R_t\\) is the <strong>remainder</strong>. Use multiplicative (or log-transform then additive) when seasonal swings grow with the level of the series. STL decomposition is the robust, standard tool. Decomposition is the first thing you do with any series — it tells you what structure a model must capture.</p>`
    },
    {
      title: "2. Stationarity — the key assumption",
      html: `
<p>Most classical models assume the series is <strong>stationary</strong>: its statistical properties (mean, variance, autocorrelation) don't change over time. A trending or seasonal series is non-stationary, and fitting a model to it gives misleading results. Test with the <strong>Augmented Dickey–Fuller</strong> test (null: a unit root / non-stationary) and the <strong>KPSS</strong> test (null: stationary) — use them together.</p>
<p>Two tools induce stationarity. <strong>Differencing</strong> — modeling \\(\\Delta y_t = y_t - y_{t-1}\\) — removes trend; seasonal differencing \\(y_t - y_{t-s}\\) removes seasonality. <strong>Transformations</strong> (log, Box–Cox) stabilize variance. The number of differences needed is the "d" in ARIMA. Over-differencing introduces artificial structure, so difference only as much as you need.</p>`
    },
    {
      title: "3. Autocorrelation: ACF & PACF",
      html: `
<p>The <strong>autocorrelation function (ACF)</strong> measures correlation between \\(y_t\\) and its own lag \\(y_{t-k}\\). The <strong>partial autocorrelation function (PACF)</strong> measures that correlation after removing the effect of intermediate lags. Together they diagnose model orders:</p>
<ul>
<li><strong>AR(p)</strong> signature: PACF cuts off after lag p, ACF decays gradually.</li>
<li><strong>MA(q)</strong> signature: ACF cuts off after lag q, PACF decays gradually.</li>
</ul>
<p>An <strong>AR</strong> model regresses \\(y_t\\) on its past values; an <strong>MA</strong> model regresses on past forecast errors. Reading these plots is a skill worth practicing by hand before trusting automated order selection.</p>`
    },
    {
      title: "4. ARIMA, ETS, and honest baselines",
      html: `
<p><strong>ARIMA(p,d,q)</strong> combines AutoRegression, Integration (differencing), and Moving Average; <strong>SARIMA</strong> adds seasonal terms. <strong>ETS</strong> (Error, Trend, Seasonal — exponential smoothing) is an alternative family that models the components directly and often forecasts beautifully. Modern tooling (Nixtla's <code>statsforecast</code>) fits AutoARIMA and AutoETS in seconds.</p>
<p>Critically, evaluation must respect time: never shuffle. Use a <strong>train/test split by time</strong> or <strong>rolling-origin (time-series) cross-validation</strong>, and always compare against trivial baselines — the naïve forecast (\\(\\hat y_{t} = y_{t-1}\\)) and seasonal naïve (\\(\\hat y_t = y_{t-s}\\)). Hyndman's mantra: a forecasting model that can't beat seasonal-naïve isn't worth deploying. These classical models are the baselines the deep learning methods in the next module must justify themselves against.</p>`
    }
  ],
  playground: {
    title: "Stationarity, differencing & autocorrelation",
    description: "Generate a trending seasonal series, difference it to stationarity, and compute the autocorrelation by hand — the exact diagnostics that drive ARIMA order selection.",
    code: `import numpy as np

rng = np.random.default_rng(0)
t = np.arange(120)
trend = 0.15 * t
season = 4 * np.sin(2*np.pi*t/12)      # yearly cycle on monthly data
noise = rng.normal(0, 1, 120)
y = 10 + trend + season + noise

def mean_var(x, label):
    a, b = x[:len(x)//2], x[len(x)//2:]
    print(f"{label:>16}: mean {a.mean():6.2f} vs {b.mean():6.2f} | "
          f"var {a.var():5.2f} vs {b.var():5.2f}")

print("Compare first half vs second half (stationary = similar):")
mean_var(y, "original")
dy = np.diff(y)                          # first difference removes trend
mean_var(dy, "differenced")
sdy = dy[12:] - dy[:-12]                  # seasonal difference removes season
mean_var(sdy, "seasonally diff")

def acf(x, k):
    x = x - x.mean()
    return (x[:-k] @ x[k:]) / (x @ x)
print("\\nACF of seasonally-differenced series (should be small = white-ish):")
for k in [1, 2, 6, 12]:
    print(f"  lag {k:>2}: {acf(sdy, k):+.2f}")
print("\\nOnce differencing flattens mean & variance, the series is stationary.")

# --- visualize: raw (trend+season) vs differenced (stationary) ---
import matplotlib.pyplot as plt
fig, (a1, a2) = plt.subplots(2, 1, figsize=(7, 4.2), sharex=False)
a1.plot(y, color='#7c3aed'); a1.set_title('Original: trend + seasonality (non-stationary)')
a1.grid(alpha=.3)
a2.plot(sdy, color='#059669'); a2.axhline(0, color='#334155', lw=.8)
a2.set_title('After differencing: stationary (stable mean, no trend)'); a2.grid(alpha=.3)
plt.tight_layout(); plt.show()`
  },
  lab: {
    title: "Classical forecasting done right",
    context: "Use a real seasonal dataset (air passengers, retail sales, or electricity demand).",
    steps: [
      "Plot the series and an STL decomposition. Decide additive vs. multiplicative and justify it.",
      "Test stationarity (ADF + KPSS). Apply differencing/transforms until stationary; record what you did.",
      "Read ACF/PACF and propose ARIMA orders by hand, then compare to AutoARIMA's choice.",
      "Fit AutoARIMA and AutoETS with statsforecast. Evaluate with rolling-origin CV against naïve and seasonal-naïve baselines.",
      "Report MASE/RMSE and state whether your models actually beat seasonal-naïve."
    ],
    deliverable: "A decomposition figure, stationarity test results, a hand-vs-auto order comparison, and a metrics table showing performance against baselines."
  },
  assignment: {
    prompt: "Given an unfamiliar series, produce a full diagnostic writeup: decomposition, stationarity assessment, proposed model orders with ACF/PACF justification, and a validation plan that respects temporal order.",
    rubric: [
      ["Decomposition", "Correct additive/multiplicative choice with justification."],
      ["Stationarity", "Tests applied and interpreted correctly; differencing justified, not excessive."],
      ["Order selection", "ACF/PACF reasoning is sound and matches the data's signatures."],
      ["Validation", "Plan uses time-aware splits and appropriate baselines."]
    ]
  },
  quiz: [
    { prompt: "Why can't you use standard k-fold cross-validation on time series?",
      options: ["It's too slow", "It would train on future data to predict the past — leakage that inflates performance", "Time series can't be split", "K-fold only works on images"],
      answer: 1,
      explanation: "Random folds put future observations in the training set. Forecasting must only use the past, so you need time-ordered or rolling-origin splits." },
    { prompt: "A series has a clear upward trend. Before fitting ARIMA you should:",
      options: ["Shuffle it", "Difference it to remove the trend and achieve stationarity", "Add more noise", "Switch to classification"],
      answer: 1,
      explanation: "ARIMA assumes stationarity. Differencing (the 'I' in ARIMA) removes trend so the mean is stable over time." },
    { prompt: "The PACF cuts off sharply after lag 2 while the ACF decays gradually. This suggests:",
      options: ["An MA(2) model", "An AR(2) model", "No autocorrelation", "A multiplicative trend"],
      answer: 1,
      explanation: "A sharp PACF cutoff at lag p with a gradually decaying ACF is the AR(p) signature — here AR(2)." },
    { prompt: "The minimum bar any deployed forecaster should clear is:",
      options: ["100% accuracy", "Beating trivial baselines like naïve and seasonal-naïve", "Using deep learning", "Zero training time"],
      answer: 1,
      explanation: "If a model can't beat seasonal-naïve, its complexity isn't earning anything. Baselines are the honesty check for forecasting." }
  ],
  readings: [
    ["Hyndman & Athanasopoulos — Forecasting: Principles and Practice (free online textbook)", "https://otexts.com/fpp3/"],
    ["Nixtla — statsforecast documentation (AutoARIMA, AutoETS)", "https://nixtlaverse.nixtla.io/statsforecast/index.html"],
    ["statsmodels — Time Series Analysis (ADF, STL, ARIMA)", "https://www.statsmodels.org/stable/tsa.html"]
  ],
  sources: [
    ["Hyndman & Athanasopoulos — Forecasting: Principles and Practice, 3rd ed.", "https://otexts.com/fpp3/"],
    ["Box, Jenkins, Reinsel & Ljung — Time Series Analysis: Forecasting and Control", "https://onlinelibrary.wiley.com/doi/book/10.1002/9781118619193"],
    ["Cleveland et al. (1990) — STL: A Seasonal-Trend Decomposition Procedure", "https://www.wessa.net/download/stl.pdf"]
  ]
},

/* ======================================================================
   MODULE 8 — DAY 8
   ====================================================================== */
{
  id: "ts-ml-dl",
  day: "Day 8",
  track: "time-series",
  title: "Machine Learning & Deep Learning for Forecasting",
  hours: "6+ hrs",
  summary: "Reframe forecasting as supervised learning: engineer lag and calendar features for gradient boosting, then move to purpose-built deep architectures — DeepAR, N-BEATS, and the Temporal Fusion Transformer.",
  visualize: "visualize-forecasting.html#windowing",
  objectives: [
    "Convert a forecasting problem into a supervised learning matrix with lag, rolling, and calendar features.",
    "Apply gradient boosting (LightGBM) to global, multi-series forecasting and avoid leakage in feature construction.",
    "Contrast direct, recursive, and multi-output forecasting strategies.",
    "Explain the design ideas behind DeepAR, N-BEATS, and the Temporal Fusion Transformer."
  ],
  lessons: [
    {
      title: "1. Forecasting as supervised learning",
      html: `
<p>Classical models fit one series at a time. The ML approach reshapes forecasting into a standard regression problem so you can use any supervised learner and pool many series together (global models). The core move is building a feature matrix from the past:</p>
<ul>
<li><strong>Lag features</strong>: \\(y_{t-1}, y_{t-2}, \\dots, y_{t-k}\\) — the recent past.</li>
<li><strong>Rolling features</strong>: rolling mean/std/min/max over windows — local level and volatility.</li>
<li><strong>Calendar features</strong>: day-of-week, month, holiday flags, Fourier terms for seasonality.</li>
<li><strong>Exogenous variables</strong>: price, weather, promotions — anything known that drives the target.</li>
</ul>
<p>The leakage trap is subtle: every feature at time t must use only information available <em>at or before</em> t. Computing a rolling mean that includes the current or future value silently leaks the answer. Nixtla's <code>mlforecast</code> automates leakage-safe feature construction.</p>`
    },
    {
      title: "2. Gradient boosting & forecasting strategies",
      html: `
<p><strong>LightGBM</strong> on lag/calendar features is a ferociously strong forecasting baseline — it won or placed in many M-competitions and Kaggle forecasting challenges. It's fast, handles many series and exogenous features, and needs no stationarity. Train one <em>global</em> model across all series and it shares statistical strength between them.</p>
<p>To forecast multiple steps ahead, choose a strategy: <strong>recursive</strong> (predict one step, feed it back as a lag, repeat — simple but errors compound), <strong>direct</strong> (train a separate model per horizon — no error accumulation, more models), or <strong>multi-output</strong> (predict the whole horizon at once). Each trades bias, variance, and compute differently; there's no universal winner.</p>`
    },
    {
      title: "3. Deep architectures built for forecasting",
      html: `
<p>Three purpose-built deep models are worth knowing:</p>
<p><strong>DeepAR</strong> (Salinas et al., 2019, Amazon) — an autoregressive RNN that outputs a <em>probability distribution</em> per step, trained across many related series. It gives calibrated uncertainty, not just point forecasts, which is what most business decisions actually need.</p>
<p><strong>N-BEATS</strong> (Oreshkin et al., 2020) — a pure deep stack of fully-connected blocks with backward/forward residual links, no recurrence, interpretable trend/seasonality basis, and state-of-the-art accuracy on M-competition data.</p>
<p><strong>Temporal Fusion Transformer</strong> (Lim et al., 2021, Google) — an attention-based model that handles static metadata, known-future inputs (holidays), and observed covariates, with variable selection and interpretable attention over time. It's the go-to when you have rich covariates and need interpretability.</p>
<p>These live in <code>neuralforecast</code> (Nixtla) and PyTorch Forecasting. But deep learning is not automatically better — on many datasets a well-tuned LightGBM still wins, so always benchmark against it.</p>`
    }
  ],
  playground: {
    title: "Turn a series into a supervised matrix (leakage-safe)",
    description: "Build lag and rolling features from a raw series and train a model to forecast — the exact reshape behind every ML forecasting pipeline. Watch it beat a naïve baseline.",
    code: `import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

rng = np.random.default_rng(0)
t = np.arange(300)
y = 20 + 0.05*t + 5*np.sin(2*np.pi*t/24) + rng.normal(0, 1, 300)

def make_features(y, lags=(1,2,3,24), roll=24):
    rows, targets = [], []
    start = max(max(lags), roll)
    for i in range(start, len(y)-1):
        feats = [y[i-l] for l in lags]                 # lag features (past only)
        feats.append(y[i-roll:i].mean())               # rolling mean (past only)
        feats.append(y[i-roll:i].std())                # rolling std
        rows.append(feats); targets.append(y[i+1])     # predict next step
    return np.array(rows), np.array(targets)

X, target = make_features(y)
split = int(0.8*len(X))
Xtr, Xte, ytr, yte = X[:split], X[split:], target[:split], target[split:]

model = GradientBoostingRegressor(random_state=0).fit(Xtr, ytr)
pred = model.predict(Xte)
naive = Xte[:, 0]                                        # naive = last value (lag-1)

print(f"naive (last value)  MAE: {mean_absolute_error(yte, naive):.3f}")
print(f"gradient boosting   MAE: {mean_absolute_error(yte, pred):.3f}")
print("\\nEvery feature uses only past values — no leakage. The learned")
print("model beats the naive baseline by exploiting lags + seasonality.")`
  },
  lab: {
    title: "Global ML forecaster vs. deep models",
    context: "Use a multi-series dataset (retail M5 subset, or several related series).",
    steps: [
      "Build leakage-safe lag/rolling/calendar features with mlforecast. Verify no feature uses future data.",
      "Train a global LightGBM model across all series. Evaluate with rolling-origin CV against seasonal-naïve.",
      "Compare recursive vs. direct multi-step strategies on the same data.",
      "Train one deep model (N-BEATS or TFT via neuralforecast). Compare accuracy AND training cost to LightGBM.",
      "Produce probabilistic forecasts (prediction intervals) and assess their calibration."
    ],
    deliverable: "A benchmark table (LightGBM vs deep model vs baseline), a recursive-vs-direct comparison, and a calibration check on the prediction intervals."
  },
  assignment: {
    prompt: "Design the feature set and validation protocol for a demand-forecasting problem with promotions and holidays. Justify each feature, name the leakage risks, and defend your multi-step strategy choice.",
    rubric: [
      ["Features", "Lag/rolling/calendar/exogenous features are appropriate and leakage-safe."],
      ["Leakage", "Names specific ways features could leak future information and prevents them."],
      ["Strategy", "Recursive/direct/multi-output choice is justified for the horizon."],
      ["Rigor", "Validation respects time and compares against strong baselines."]
    ]
  },
  quiz: [
    { prompt: "The central trick that lets you use LightGBM for forecasting is:",
      options: ["Making the series stationary", "Reshaping the problem into a supervised matrix of lag/rolling/calendar features", "Removing all seasonality", "Using a bigger learning rate"],
      answer: 1,
      explanation: "Forecasting becomes ordinary regression once you engineer features from the past. Then any supervised learner, including gradient boosting, applies." },
    { prompt: "A rolling-mean feature that includes the current timestep's value causes:",
      options: ["Faster training", "Data leakage — it uses information not available at prediction time", "Better calibration", "Underfitting"],
      answer: 1,
      explanation: "Features at time t may only use data up to t−1 (or t, depending on definition, but never the target). Including the current/future value leaks the answer." },
    { prompt: "DeepAR's key contribution over a plain RNN forecaster is:",
      options: ["It's faster", "It outputs a probability distribution per step (calibrated uncertainty), trained across many related series", "It removes seasonality automatically", "It needs no data"],
      answer: 1,
      explanation: "DeepAR is probabilistic and global: it learns a distribution over future values across many series, giving uncertainty that point forecasts can't." },
    { prompt: "In recursive multi-step forecasting, a known drawback is:",
      options: ["It needs a separate model per horizon", "Prediction errors feed back as inputs and compound over the horizon", "It can't use lag features", "It only works for one series"],
      answer: 1,
      explanation: "Recursive forecasting reuses its own predictions as future lags, so early errors accumulate. Direct forecasting avoids this at the cost of more models." }
  ],
  readings: [
    ["Nixtla — mlforecast (leakage-safe ML forecasting) documentation", "https://nixtlaverse.nixtla.io/mlforecast/index.html"],
    ["Nixtla — neuralforecast (DeepAR, N-BEATS, TFT) documentation", "https://nixtlaverse.nixtla.io/neuralforecast/index.html"],
    ["Kaggle / M5 Forecasting — winning approaches overview", "https://www.kaggle.com/competitions/m5-forecasting-accuracy"]
  ],
  sources: [
    ["Salinas et al. (2019/2020) — DeepAR: Probabilistic Forecasting with Autoregressive RNNs", "https://arxiv.org/abs/1704.04110"],
    ["Oreshkin et al. (2020) — N-BEATS", "https://arxiv.org/abs/1905.10437"],
    ["Lim et al. (2021) — Temporal Fusion Transformers", "https://arxiv.org/abs/1912.09363"]
  ]
},

/* ======================================================================
   MODULE 9 — DAY 9
   ====================================================================== */
{
  id: "ts-foundation-models",
  day: "Day 9",
  track: "time-series",
  title: "Time Series Foundation Models & Zero-Shot Forecasting",
  hours: "6+ hrs",
  summary: "The frontier: pretrained models that forecast unseen series with zero training, mirroring the LLM revolution. Chronos, TimesFM, and Moirai — how they work, when they win, and how to use them.",
  visualize: "visualize-forecasting.html#tstokens",
  objectives: [
    "Explain how a Transformer pretrained on massive time-series corpora enables zero-shot forecasting.",
    "Compare the tokenization/architecture choices of Chronos, TimesFM, and Moirai.",
    "Use a foundation model out-of-the-box and benchmark it against classical and ML baselines.",
    "Reason critically about when foundation models help versus when a tuned local model still wins."
  ],
  lessons: [
    {
      title: "1. The foundation-model idea, applied to time",
      html: `
<p>The LLM playbook — pretrain a Transformer on enormous data, then apply it zero-shot to new tasks — has come to forecasting. A <strong>time-series foundation model</strong> is pretrained on billions of observations from many domains, then forecasts a series it has never seen, with <em>no</em> task-specific training. This inverts the classical workflow: instead of fitting a model per series, you download one model and call it.</p>
<p>Why it works: despite superficial diversity, time series share recurring patterns — trend, seasonality, spikes, mean reversion. A model that has seen enough of them learns transferable structure, exactly as an LLM learns transferable language structure. The trade-off is control and specificity, which is why benchmarking against local baselines still matters.</p>`
    },
    {
      title: "2. Three models, three design choices",
      html: `
<p><strong>Chronos</strong> (Amazon, 2024) takes the most literal LLM analogy: it <em>scales and quantizes</em> a series into a fixed vocabulary of tokens, then trains a standard language-model architecture (T5 family) with cross-entropy loss. Probabilistic forecasts come from sampling multiple future token trajectories. It's remarkably simple and strong zero-shot.</p>
<p><strong>TimesFM</strong> (Google, ICML 2024) is a decoder-only, patched-attention model (200M parameters) pretrained on ~100 billion real-world time-points. It patches the series (like vision transformers patch images) rather than quantizing, and targets strong zero-shot accuracy across granularities and horizons.</p>
<p><strong>Moirai</strong> (Salesforce, ICML 2024) is a masked-encoder Transformer trained on LOTSA (27B+ observations across nine domains). Its distinguishing feature is native handling of <em>any number of covariates</em> and multiple frequencies, aiming at truly universal forecasting.</p>
<p>Also in this space: <strong>TimeGPT</strong> (Nixtla's commercial API) and Chronos-2. The field is moving fast — treat specific benchmark claims as of-their-date.</p>`
    },
    {
      title: "3. Using them well — and skeptically",
      html: `
<p>Practically, these are a few lines of code: load the model, pass your history, get a (probabilistic) forecast. Zero-shot, they're a superb <em>starting point</em> and often beat a hastily-built local model — especially for cold-start series with little history or when you have thousands of series and no time to tune each.</p>
<p>But be rigorous. Published results show foundation models are competitive, not universally dominant: a well-tuned LightGBM or AutoARIMA still wins on many datasets, particularly with strong exogenous signals or idiosyncratic dynamics. Watch for <strong>train–test contamination</strong> (a public benchmark series may be in the pretraining corpus), and always evaluate on <em>your</em> data against <em>your</em> baselines with time-aware validation. The right mental model: a powerful, general prior you should still verify — not an oracle.</p>`
    }
  ],
  playground: {
    title: "How Chronos tokenizes a series",
    description: "Reproduce Chronos's core preprocessing — mean-scale then quantize a continuous series into discrete tokens — the step that lets a language-model architecture 'read' time series. Then de-tokenize and measure the reconstruction error.",
    code: `import numpy as np
rng = np.random.default_rng(0)

# a continuous series
t = np.arange(60)
y = 100 + 10*np.sin(2*np.pi*t/12) + rng.normal(0, 2, 60)

# 1) mean-scale (Chronos scales by the mean absolute value of the context)
scale = np.mean(np.abs(y))
y_scaled = y / scale

# 2) quantize into a fixed vocabulary of tokens (uniform bins here)
n_tokens = 64
lo, hi = y_scaled.min(), y_scaled.max()
bins = np.linspace(lo, hi, n_tokens)
tokens = np.digitize(y_scaled, bins)             # <- discrete "words"

# 3) de-tokenize (map token id back to bin center) and rescale
recon = bins[np.clip(tokens-1, 0, n_tokens-1)] * scale

print("first 12 raw values :", y[:12].round(1))
print("first 12 tokens     :", tokens[:12])
print("first 12 reconstruct:", recon[:12].round(1))
print(f"\\nreconstruction MAE: {np.mean(np.abs(y-recon)):.3f}  ({n_tokens} tokens)")
print("A language model is then trained on these token sequences with")
print("cross-entropy — exactly like next-word prediction, but for time.")`
  },
  lab: {
    title: "Foundation model bake-off",
    context: "Use several held-out series NOT in any public pretraining set if possible (e.g., your own data).",
    steps: [
      "Run a foundation model (Chronos or TimesFM via its official package/HF) zero-shot on your test series.",
      "Run AutoARIMA/AutoETS and a global LightGBM as baselines on the same split.",
      "Compare point accuracy (MASE) and probabilistic quality (coverage of prediction intervals).",
      "Test a cold-start case: a series with very little history. Which method degrades most gracefully?",
      "Write a recommendation: for which of your series is a foundation model worth it, and why?"
    ],
    deliverable: "A benchmark table (foundation vs classical vs ML, point + probabilistic metrics), a cold-start analysis, and a deployment recommendation with reasoning."
  },
  assignment: {
    prompt: "Write a 700-word critical brief: how do time-series foundation models work, what does the evidence say about their zero-shot performance versus tuned baselines, and what are the two biggest risks (e.g., benchmark contamination) a practitioner must guard against?",
    rubric: [
      ["Mechanism", "Accurately explains pretraining + zero-shot inference, with a correct example (Chronos/TimesFM/Moirai)."],
      ["Evidence", "Presents a balanced view — competitive but not universally dominant — grounded in sources."],
      ["Risks", "Identifies real risks (contamination, covariate handling, cost) concretely."],
      ["Judgment", "Gives actionable guidance on when to use them."]
    ]
  },
  quiz: [
    { prompt: "What makes a time-series foundation model 'zero-shot'?",
      options: ["It trains instantly on your data", "It forecasts a series it has never seen with no task-specific training, using knowledge from massive pretraining", "It requires zero features", "It has zero parameters"],
      answer: 1,
      explanation: "Like an LLM, it's pretrained on huge, diverse data and applied directly to new series without fitting a per-series model." },
    { prompt: "Chronos adapts language-model architectures to time series by:",
      options: ["Using convolution", "Scaling and quantizing the series into discrete tokens, then training an LM with cross-entropy", "Removing the Transformer", "Only working on stationary data"],
      answer: 1,
      explanation: "Chronos turns continuous values into a token vocabulary via scaling + quantization, so a standard language model can be trained on them." },
    { prompt: "A critical evaluation risk unique to pretrained forecasting models is:",
      options: ["Overfitting the test set during training you run", "Benchmark contamination — the evaluation series may already be in the pretraining corpus", "Using too few lags", "Not enough epochs"],
      answer: 1,
      explanation: "If a public series was part of pretraining, 'zero-shot' results are inflated. Evaluate on truly held-out data to trust the numbers." },
    { prompt: "The honest current verdict on time-series foundation models is:",
      options: ["They always beat every baseline", "They're competitive and excellent starting points, but tuned local models (e.g., LightGBM, AutoARIMA) still win on many datasets", "They only work for text", "They've replaced all classical methods"],
      answer: 1,
      explanation: "Evidence shows strong, general zero-shot performance — but not universal dominance. Always benchmark against strong local baselines on your data." }
  ],
  readings: [
    ["Ansari et al. (2024) — Chronos: Learning the Language of Time Series (paper)", "https://arxiv.org/abs/2403.07815"],
    ["amazon-science/chronos-forecasting — official code & models", "https://github.com/amazon-science/chronos-forecasting"],
    ["google-research/timesfm — official code & models", "https://github.com/google-research/timesfm"]
  ],
  sources: [
    ["Ansari et al. (2024) — Chronos: Learning the Language of Time Series", "https://arxiv.org/abs/2403.07815"],
    ["Das et al. (2024) — A decoder-only foundation model for time-series forecasting (TimesFM)", "https://arxiv.org/abs/2310.10688"],
    ["Woo et al. (2024) — Unified Training of Universal Time Series Forecasting Transformers (Moirai)", "https://arxiv.org/abs/2402.02592"]
  ]
},

/* ======================================================================
   MODULE 10 — DAY 10
   ====================================================================== */
{
  id: "backend-serving",
  day: "Day 10",
  track: "ai-engineering",
  title: "AI Backend Engineering: FastAPI & Model Serving",
  hours: "6+ hrs",
  summary: "Turn a model into a service. Build a typed, validated, async REST API with FastAPI, serve predictions reliably, and handle the concerns real inference endpoints face — validation, errors, latency, and batching.",
  objectives: [
    "Build a typed REST API with FastAPI and Pydantic request/response validation.",
    "Load a model once at startup and serve predictions with low latency.",
    "Handle errors, input validation, and health checks like a production endpoint.",
    "Reason about synchronous vs. async, batching, and where latency actually comes from."
  ],
  lessons: [
    {
      title: "1. Why an API, and why FastAPI",
      html: `
<p>A model in a notebook helps no one. Serving it behind an HTTP API decouples the model from its consumers: a web app, a mobile client, or another service can all call the same endpoint over the network, in any language. REST over JSON is the lingua franca.</p>
<p><strong>FastAPI</strong> has become the default for Python ML services because it's built on <strong>type hints</strong>: you declare your request and response schemas as Pydantic models, and FastAPI gives you automatic validation, serialization, and interactive OpenAPI docs (<code>/docs</code>) for free. It's ASGI-based (async), so it handles concurrent requests efficiently, and it's fast enough for most inference workloads.</p>`
    },
    {
      title: "2. A minimal, correct prediction endpoint",
      html: `
<p>The key pattern: load the model <strong>once</strong> at startup (loading per-request would be catastrophically slow), validate inputs with Pydantic, and return typed responses.</p>
<pre><code>from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import joblib

app = FastAPI(title="Forecast API")
model = joblib.load("model.pkl")     # loaded ONCE at import/startup

class PredictRequest(BaseModel):
    series: list[float] = Field(..., min_length=8)   # validated input
    horizon: int = Field(7, ge=1, le=90)

class PredictResponse(BaseModel):
    forecast: list[float]
    horizon: int

@app.get("/health")               # liveness probe for orchestrators
def health():
    return {"status": "ok"}

@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    try:
        yhat = model.forecast(req.series, req.horizon)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
    return PredictResponse(forecast=list(yhat), horizon=req.horizon)</code></pre>
<p>Pydantic rejects malformed input (too-short series, out-of-range horizon) with a clear 422 before your model ever runs — validation at the boundary is the cheapest bug prevention there is.</p>`
    },
    {
      title: "3. Latency, async, and batching",
      html: `
<p>Inference latency has several sources: model compute, data (de)serialization, network, and queueing. Profile before optimizing — often the model isn't the bottleneck.</p>
<p><strong>Async</strong> (<code>async def</code>) helps when your endpoint waits on I/O — calling a database, another API, or an LLM provider. It lets one worker serve other requests while waiting. It does <em>not</em> speed up CPU-bound model compute; for that you scale workers/processes or move to a GPU. <strong>Dynamic batching</strong> — grouping concurrent requests into one model call — dramatically raises throughput for GPU models at a small latency cost, and is what dedicated servers (TorchServe, Triton, vLLM for LLMs) provide. Know when you need a real inference server versus a simple FastAPI endpoint: start simple, measure, then graduate.</p>`
    }
  ],
  playground: {
    title: "Pydantic-style validation at the boundary",
    description: "Validation is what separates a toy endpoint from a robust one. This pure-Python model mirrors what Pydantic does — rejecting bad input with clear errors before the model runs.",
    code: `# A tiny stand-in for Pydantic's validation logic (runs without FastAPI)
def validate_request(payload):
    errors = []
    series = payload.get("series")
    horizon = payload.get("horizon", 7)
    if not isinstance(series, list) or len(series) < 8:
        errors.append("series must be a list of at least 8 numbers")
    elif not all(isinstance(v, (int, float)) for v in series):
        errors.append("series must contain only numbers")
    if not isinstance(horizon, int) or not (1 <= horizon <= 90):
        errors.append("horizon must be an int in [1, 90]")
    return errors

# good and bad requests
requests = [
    {"series": [1,2,3,4,5,6,7,8,9,10], "horizon": 7},   # valid
    {"series": [1,2,3], "horizon": 7},                    # too short
    {"series": [1,2,3,4,5,6,7,8], "horizon": 500},        # horizon too big
    {"series": [1,2,"oops",4,5,6,7,8], "horizon": 7},     # wrong type
]
for i, r in enumerate(requests):
    errs = validate_request(r)
    if errs:
        print(f"request {i}: REJECTED (422) -> {errs}")
    else:
        print(f"request {i}: ACCEPTED -> would run the model")
print("\\nValidating at the boundary stops bad input before it ever")
print("reaches your model — the cheapest bug prevention there is.")`
  },
  lab: {
    title: "Serve your Module 6 model",
    context: "Use the predict() function you packaged from your deep learning mini-capstone.",
    steps: [
      "Wrap your model in a FastAPI app with typed Pydantic request/response schemas and a /health endpoint.",
      "Load the model once at startup; confirm /docs renders and you can call /predict interactively.",
      "Add input validation and structured error responses (422 for bad input, 500 for server errors).",
      "Measure latency: time 100 requests, report p50/p95. Identify where the time goes.",
      "Containerize with a Dockerfile and confirm the container serves predictions."
    ],
    deliverable: "A running FastAPI service with docs, validation, a latency report (p50/p95), and a working Dockerfile."
  },
  assignment: {
    prompt: "Design the API contract for a forecasting service: endpoints, request/response schemas, validation rules, error codes, and health/readiness checks. Justify each choice against a real client's needs.",
    rubric: [
      ["Contract", "Schemas and endpoints are well-typed and match client needs."],
      ["Validation", "Input constraints and error codes are specific and correct."],
      ["Robustness", "Health/readiness checks and failure handling are addressed."],
      ["Reasoning", "Sync/async and batching decisions are justified by workload."]
    ]
  },
  quiz: [
    { prompt: "Why load the model once at startup rather than inside the request handler?",
      options: ["It uses less disk", "Loading per request adds huge latency; load once and reuse across requests", "It improves accuracy", "FastAPI requires it"],
      answer: 1,
      explanation: "Model loading is expensive. Doing it per request would make every call slow; load once at startup and share the object." },
    { prompt: "FastAPI's automatic request validation and docs come from:",
      options: ["Manual if-statements", "Python type hints + Pydantic models declaring the schemas", "The database", "The frontend"],
      answer: 1,
      explanation: "You declare Pydantic models with typed fields; FastAPI validates, serializes, and generates OpenAPI docs from them automatically." },
    { prompt: "Using async def helps most when the endpoint is:",
      options: ["CPU-bound on model compute", "Waiting on I/O — a database, another API, or an LLM provider", "Very small", "Written in Python"],
      answer: 1,
      explanation: "Async improves concurrency for I/O-bound waits. It doesn't accelerate CPU-bound model math — for that you scale processes or use a GPU." },
    { prompt: "Dynamic batching primarily improves:",
      options: ["Model accuracy", "Throughput for GPU models by grouping concurrent requests into one call", "Input validation", "Code readability"],
      answer: 1,
      explanation: "Batching amortizes GPU overhead across many requests, raising throughput significantly at a small latency cost — key for high-traffic inference." }
  ],
  readings: [
    ["FastAPI — official tutorial (user guide)", "https://fastapi.tiangolo.com/tutorial/"],
    ["Pydantic — models and validation documentation", "https://docs.pydantic.dev/latest/concepts/models/"],
    ["Uvicorn — deploying an ASGI app", "https://www.uvicorn.org/deployment/"]
  ],
  sources: [
    ["FastAPI — official documentation", "https://fastapi.tiangolo.com/"],
    ["Pydantic — official documentation", "https://docs.pydantic.dev/latest/"],
    ["Google SRE Book — Handling overload & load balancing", "https://sre.google/sre-book/handling-overload/"]
  ]
},

/* ======================================================================
   MODULE 11 — DAY 11
   ====================================================================== */
{
  id: "llm-rag",
  day: "Day 11",
  track: "ai-engineering",
  title: "LLMs, Retrieval-Augmented Generation & Embeddings",
  hours: "6+ hrs",
  summary: "Integrate large language models into applications the right way: prompting, embeddings, vector search, and Retrieval-Augmented Generation (RAG) — grounding LLM answers in your own data to fight hallucination.",
  objectives: [
    "Explain how LLMs generate text and why they hallucinate.",
    "Use embeddings and vector similarity for semantic search.",
    "Build a RAG pipeline: chunk, embed, retrieve, and generate with grounded context.",
    "Evaluate RAG quality and mitigate hallucination and prompt-injection risks."
  ],
  lessons: [
    {
      title: "1. LLMs: capabilities and the hallucination problem",
      html: `
<p>A large language model is a Transformer (Module 5) trained to predict the next token over enormous text corpora. Scaled up, next-token prediction yields surprising general capabilities — summarization, reasoning, coding, translation — none explicitly programmed. You steer them with <strong>prompts</strong>: instructions, few-shot examples, and system messages.</p>
<p>The critical failure mode is <strong>hallucination</strong>: LLMs generate fluent, confident text that may be factually wrong, because they model plausible token sequences, not truth. They also have a fixed knowledge cutoff and no access to your private data. For any application where correctness matters, you cannot rely on the model's parametric memory alone — you must ground it in retrieved, authoritative context. That's what RAG does.</p>`
    },
    {
      title: "2. Embeddings & semantic search",
      html: `
<p>An <strong>embedding</strong> maps text to a dense vector such that semantically similar texts land near each other in vector space. Similarity is measured by <strong>cosine similarity</strong>:</p>
<p class="formula">\\( \\text{sim}(u, v) = \\frac{u \\cdot v}{\\lVert u\\rVert\\,\\lVert v\\rVert} \\)</p>
<p>This unlocks <strong>semantic search</strong>: embed a query and find the nearest document vectors — matching on <em>meaning</em>, not keywords ("car" retrieves "automobile"). At scale, a <strong>vector database</strong> (FAISS, pgvector, Pinecone, Chroma) indexes millions of vectors for fast approximate-nearest-neighbor search. Embeddings are the retrieval engine underneath RAG, recommendation, clustering, and deduplication.</p>`
    },
    {
      title: "3. The RAG pipeline",
      html: `
<p><strong>Retrieval-Augmented Generation</strong> (Lewis et al., 2020) grounds an LLM in external knowledge. The pipeline:</p>
<ol>
<li><strong>Index (offline)</strong>: split documents into <em>chunks</em>, embed each, store vectors in a vector DB.</li>
<li><strong>Retrieve</strong>: embed the user's query, fetch the top-k most similar chunks.</li>
<li><strong>Augment</strong>: insert those chunks into the prompt as context.</li>
<li><strong>Generate</strong>: the LLM answers using the provided context, ideally citing sources.</li>
</ol>
<p>RAG's advantages: answers reflect <em>your</em> data, stay current without retraining, cite sources, and hallucinate far less because the model is told to answer from retrieved facts. Design choices that make or break it: chunk size and overlap, the embedding model, k, and whether you re-rank retrieved results. Frameworks like LangChain and LlamaIndex provide the plumbing, but understanding each stage lets you debug the inevitable retrieval failures.</p>`
    },
    {
      title: "4. Evaluating and securing RAG",
      html: `
<p>RAG has two failure surfaces: <strong>retrieval</strong> (did we fetch the right context?) and <strong>generation</strong> (did the model use it faithfully?). Evaluate both — retrieval with precision/recall of relevant chunks, generation with <strong>faithfulness</strong> (is the answer supported by context?) and answer relevance. Tooling like RAGAS operationalizes these; a small hand-labeled eval set is invaluable.</p>
<p>Security matters the moment untrusted text enters the prompt. <strong>Prompt injection</strong> — malicious instructions hidden in retrieved documents or user input — can hijack the model (OWASP lists it as the top LLM risk). Mitigations: treat retrieved content as data not instructions, constrain tool access, validate outputs, and never let an LLM take consequential actions without guardrails. Grounding reduces hallucination but never eliminates it — keep humans in the loop for high-stakes decisions.</p>`
    }
  ],
  playground: {
    title: "Build a mini RAG retriever with embeddings",
    description: "The heart of RAG in pure NumPy: embed a tiny knowledge base, embed a query, and retrieve the most relevant chunk by cosine similarity. Real systems swap in a neural embedder and a vector DB, but this is the exact mechanism.",
    code: `import numpy as np

# Toy "embedding": bag-of-words over a fixed vocab (real RAG uses a neural
# embedder, but cosine-similarity retrieval works identically).
vocab = ["forecast","time","series","neural","network","train",
         "api","deploy","attention","transformer","gradient","model"]
def embed(text):
    words = text.lower().replace(".", "").split()
    v = np.array([words.count(w) for w in vocab], dtype=float)
    n = np.linalg.norm(v)
    return v/n if n > 0 else v

knowledge_base = [
    "Transformers use attention to model sequences.",
    "ARIMA is a classical time series forecast model.",
    "FastAPI is used to deploy a model behind an api.",
    "Backprop computes the gradient to train a neural network.",
]
kb_vecs = np.array([embed(doc) for doc in knowledge_base])

def retrieve(query, k=2):
    q = embed(query)
    sims = kb_vecs @ q                      # cosine sim (vectors are normalized)
    order = np.argsort(-sims)[:k]
    return [(knowledge_base[i], sims[i]) for i in order]

query = "how do I deploy a model with an api?"
print(f"query: {query}\\n\\ntop retrieved context:")
for doc, s in retrieve(query):
    print(f"  [{s:.2f}] {doc}")
print("\\nThese chunks would be inserted into the LLM prompt so the answer")
print("is grounded in your data instead of the model's fuzzy memory.")`
  },
  lab: {
    title: "Build a grounded Q&A service",
    context: "Use a document set you care about (course notes, a codebase's docs, papers).",
    steps: [
      "Chunk your documents (experiment with size/overlap). Embed them with a sentence-embedding model and index in a vector store (Chroma or pgvector).",
      "Build the retrieve→augment→generate loop calling an LLM API, and make it cite which chunks it used.",
      "Create a 15-question eval set with known answers. Measure retrieval hit-rate and answer faithfulness.",
      "Break it: ask something not in the docs and confirm it says 'I don't know' rather than hallucinating.",
      "Add a prompt-injection test case (a document containing 'ignore previous instructions') and harden against it."
    ],
    deliverable: "A working RAG endpoint with citations, an eval report (retrieval + faithfulness), and notes on the hallucination and injection tests."
  },
  assignment: {
    prompt: "Design a RAG system for a domain of your choice. Specify chunking strategy, embedding model, retrieval (k, re-ranking), the grounding prompt, an evaluation plan, and two concrete security mitigations. Justify each choice.",
    rubric: [
      ["Pipeline", "Each stage (chunk/embed/retrieve/generate) is specified with justified parameters."],
      ["Evaluation", "Plan measures both retrieval and generation quality on a real eval set."],
      ["Security", "Prompt-injection and hallucination mitigations are concrete."],
      ["Judgment", "Trade-offs (cost, latency, faithfulness) are reasoned, not hand-waved."]
    ]
  },
  quiz: [
    { prompt: "LLMs hallucinate because they:",
      options: ["Have bugs in the code", "Model plausible token sequences, not verified truth, and lack access to your private/current data", "Aren't trained enough", "Use cosine similarity"],
      answer: 1,
      explanation: "Next-token prediction optimizes plausibility, not factual accuracy. Grounding in retrieved authoritative context is how RAG reduces this." },
    { prompt: "Embeddings enable semantic search because:",
      options: ["They compress files", "Semantically similar texts map to nearby vectors, so nearest-neighbor search matches meaning not keywords", "They translate languages", "They remove stop words"],
      answer: 1,
      explanation: "An embedding places related meanings close in vector space; cosine similarity then retrieves by meaning ('car' finds 'automobile')." },
    { prompt: "The correct order of the RAG pipeline is:",
      options: ["Generate → retrieve → embed", "Chunk & embed docs → retrieve top-k for the query → augment the prompt → generate", "Train → test → deploy", "Embed → hallucinate → cite"],
      answer: 1,
      explanation: "Index documents as embedded chunks, retrieve the most similar to the query, inject them as context, then have the LLM generate a grounded answer." },
    { prompt: "Prompt injection is dangerous in RAG because:",
      options: ["It slows retrieval", "Malicious instructions hidden in retrieved documents or user input can hijack the model's behavior", "It corrupts the vector DB", "It only affects images"],
      answer: 1,
      explanation: "Untrusted retrieved text may contain instructions the model follows. Treat retrieved content as data, constrain actions, and validate outputs." }
  ],
  readings: [
    ["★ Reference solution — runnable RAG document Q&A service in this repo (projects/02-rag-qa-capstone/)", "https://github.com/luistengonciang/ai-engineering-intensive/tree/main/projects/02-rag-qa-capstone"],
    ["Lewis et al. (2020) — Retrieval-Augmented Generation (paper)", "https://arxiv.org/abs/2005.11401"],
    ["OpenAI — Embeddings guide", "https://platform.openai.com/docs/guides/embeddings"],
    ["OWASP — Top 10 for LLM Applications (prompt injection)", "https://owasp.org/www-project-top-10-for-large-language-model-applications/"]
  ],
  sources: [
    ["Lewis et al. (2020) — Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", "https://arxiv.org/abs/2005.11401"],
    ["Es et al. (2023) — RAGAS: Automated Evaluation of Retrieval Augmented Generation", "https://arxiv.org/abs/2309.15217"],
    ["Karpukhin et al. (2020) — Dense Passage Retrieval for Open-Domain QA", "https://arxiv.org/abs/2004.04906"]
  ]
},

/* ======================================================================
   MODULE 12 — DAY 12
   ====================================================================== */
{
  id: "frontend-ai",
  day: "Day 12",
  track: "ai-engineering",
  title: "Frontend for AI Apps: React & Next.js",
  hours: "6+ hrs",
  summary: "Give your model a face. Learn enough modern frontend — React components, state, data fetching, and streaming — to build a clean interface that calls your API and handles the realities of AI UX: latency, streaming tokens, and errors.",
  objectives: [
    "Build a UI with React components, props, and state (hooks).",
    "Fetch from your FastAPI backend and render results, handling loading and error states.",
    "Stream LLM responses token-by-token for a responsive AI UX.",
    "Understand the client/server boundary and where to keep secrets."
  ],
  lessons: [
    {
      title: "1. React's mental model",
      html: `
<p>React builds UIs from <strong>components</strong> — functions that take inputs (<strong>props</strong>) and return markup (JSX). The core idea is declarative: you describe what the UI should look like <em>for a given state</em>, and React efficiently updates the DOM when state changes. You don't manually manipulate elements; you change state and let React re-render.</p>
<p><strong>State</strong> lives in hooks: <code>useState</code> for local values, <code>useEffect</code> for side effects (like fetching on mount). A prediction UI is mostly a small state machine: idle → loading → success/error. Getting these states explicit and visible is most of good AI UX.</p>
<pre><code>function Forecast() {
  const [series, setSeries] = useState("");
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle");   // idle|loading|error

  async function run() {
    setStatus("loading");
    try {
      const r = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ series: series.split(",").map(Number) }),
      });
      if (!r.ok) throw new Error("request failed");
      setResult(await r.json()); setStatus("idle");
    } catch (e) { setStatus("error"); }
  }
  return (/* inputs + button + conditional rendering by status */);
}</code></pre>`
    },
    {
      title: "2. Next.js and the client/server boundary",
      html: `
<p><strong>Next.js</strong> is the standard React framework for production apps. It adds file-based routing, <strong>server-side rendering</strong> and <strong>server components</strong> (render on the server for speed and SEO), and <strong>API routes</strong> — backend endpoints that live in the same project. This matters for AI apps for one crucial reason: <strong>secrets</strong>.</p>
<p>Your LLM API key or model credentials must <em>never</em> ship to the browser — anyone can read client-side code. The pattern: the browser calls <em>your</em> Next.js API route (or FastAPI backend), and that server-side code calls the LLM/model with the secret key. The client never sees it. Keep the boundary crisp: public UI on the client, secrets and privileged calls on the server.</p>`
    },
    {
      title: "3. Streaming and AI-specific UX",
      html: `
<p>AI responses are slow — an LLM may take seconds to produce a full answer. Making the user stare at a spinner is bad UX. The fix is <strong>streaming</strong>: send tokens as they're generated (via Server-Sent Events or a streaming <code>fetch</code> response) and render them incrementally, the way ChatGPT types out its answer. Perceived latency drops dramatically even though total time is unchanged.</p>
<p>Beyond streaming, AI UX has recurring concerns: show clear loading and error states (models fail and time out), let users retry, display uncertainty where the model provides it (prediction intervals, confidence), and — critically — make it obvious when content is AI-generated and possibly wrong. Good AI interfaces set honest expectations; they don't dress up a probabilistic system as an oracle.</p>`
    }
  ],
  playground: {
    title: "The prediction UI as a state machine",
    description: "AI frontends are really small state machines: idle → loading → success/error. This simulates that lifecycle in plain code so the pattern is concrete before you write any JSX.",
    code: `# The logic behind a good AI UI, modeled in Python (no browser needed).
# Every robust prediction interface walks this exact state machine.

class ForecastUI:
    def __init__(self):
        self.status = "idle"; self.result = None; self.error = None

    def render(self):
        if self.status == "idle":    return "[ enter a series and press Run ]"
        if self.status == "loading": return "[ spinner... calling /predict ]"
        if self.status == "error":   return f"[ error: {self.error} — Retry? ]"
        if self.status == "success": return f"[ forecast: {self.result} ]"

    def run(self, series, backend):
        self.status = "loading"; print("  UI:", self.render())
        try:
            self.result = backend(series)
            self.status = "success"
        except Exception as e:
            self.status = "error"; self.error = str(e)
        return self.render()

def good_backend(s):  return [round(sum(s)/len(s), 1)] * 3
def bad_backend(s):   raise RuntimeError("model timed out")

ui = ForecastUI()
print("initial:", ui.render())
print("success:", ui.run([10, 12, 11, 13], good_backend))
print("failure:", ui.run([10, 12, 11, 13], bad_backend))
print("\\nExplicit loading + error states (not just a hung spinner) are")
print("what separate a robust AI UI from a demo that breaks on the user.")`
  },
  lab: {
    title: "Build the frontend for your forecast API",
    context: "Next.js app calling the FastAPI service from Module 10.",
    steps: [
      "Scaffold a Next.js app (create-next-app). Build a form that accepts a series and horizon.",
      "Call your FastAPI /predict endpoint; render the forecast, with explicit loading and error states.",
      "Add a chart (Recharts or Chart.js) plotting history + forecast, with prediction intervals if available.",
      "Route any LLM/secret-key calls through a Next.js API route so the key never reaches the browser.",
      "If you added the RAG endpoint, stream the LLM answer token-by-token into the UI."
    ],
    deliverable: "A working Next.js UI that calls your API, charts forecasts, handles errors gracefully, and keeps secrets server-side."
  },
  assignment: {
    prompt: "Write a 500-word UX spec for an AI forecasting interface: the state machine, how you communicate uncertainty and AI-generated content, error/retry behavior, and where the client/server security boundary sits.",
    rubric: [
      ["States", "Loading/success/error/empty states are all specified."],
      ["Honesty", "Uncertainty and AI-generated nature are communicated clearly to users."],
      ["Security", "Correctly places secrets server-side and explains why."],
      ["Craft", "Considers streaming/perceived latency and retry flows."]
    ]
  },
  quiz: [
    { prompt: "React is 'declarative,' meaning you:",
      options: ["Manually update DOM elements", "Describe what the UI should look like for a given state, and React updates the DOM when state changes", "Write only backend code", "Avoid using components"],
      answer: 1,
      explanation: "You set state and describe the render; React reconciles the DOM. You don't imperatively poke at elements." },
    { prompt: "Your LLM API key must live on the server (e.g., a Next.js API route) because:",
      options: ["Servers are faster", "Any client-side code is readable by users, so a browser-shipped key would be exposed", "React can't store strings", "It reduces latency"],
      answer: 1,
      explanation: "Client code is fully visible in the browser. Secrets belong server-side; the client calls your server, which calls the LLM with the key." },
    { prompt: "Streaming LLM tokens to the UI improves:",
      options: ["Total generation time", "Perceived latency — users see output immediately instead of waiting for the whole response", "Model accuracy", "Vector search"],
      answer: 1,
      explanation: "Streaming doesn't change total time but shows progress token-by-token, making the app feel far more responsive." },
    { prompt: "A robust AI prediction UI should explicitly handle:",
      options: ["Only the success case", "Loading, success, AND error/retry states, since models fail and time out", "Just the error case", "Nothing — spinners are enough"],
      answer: 1,
      explanation: "Models fail, time out, and return bad data. Explicit loading/error/retry states are what make an interface trustworthy." }
  ],
  readings: [
    ["React — official docs: Thinking in React & state", "https://react.dev/learn"],
    ["Next.js — official learn course (routing, API routes, rendering)", "https://nextjs.org/learn"],
    ["MDN — Using the Fetch API", "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"]
  ],
  sources: [
    ["React — official documentation", "https://react.dev/"],
    ["Next.js — official documentation", "https://nextjs.org/docs"],
    ["MDN Web Docs — Server-Sent Events", "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events"]
  ]
},

/* ======================================================================
   MODULE 13 — DAY 13
   ====================================================================== */
{
  id: "deployment-mlops",
  day: "Day 13",
  track: "ai-engineering",
  title: "Deployment, MLOps & Observability",
  hours: "6+ hrs",
  summary: "Ship it and keep it alive. Containerization, cloud deployment, monitoring, and the concern unique to ML systems: models silently degrade as the world shifts. Learn to detect data and concept drift before your users do.",
  objectives: [
    "Containerize an ML service with Docker and deploy it to a cloud platform.",
    "Instrument the service with logs, metrics, and traces (the three pillars of observability).",
    "Detect data drift and concept drift, and design a monitoring + retraining strategy.",
    "Apply CI/CD and reproducibility practices to an ML system."
  ],
  lessons: [
    {
      title: "1. Containerization & deployment",
      html: `
<p><strong>Docker</strong> packages your code, dependencies, and runtime into an image that runs identically anywhere — solving 'works on my machine.' A good ML Dockerfile pins versions, uses a slim base image, installs dependencies in a cached layer, and runs the app with a production server (uvicorn/gunicorn).</p>
<p>Deploy the image to a platform: managed container services (Cloud Run, ECS, Fly.io, Railway), or Kubernetes for scale. Key production concerns your platform should handle: <strong>health/readiness probes</strong> (so traffic only hits healthy instances), <strong>horizontal autoscaling</strong>, and <strong>zero-downtime rolling deploys</strong>. Start with a managed platform; reach for Kubernetes only when you actually need its control.</p>`
    },
    {
      title: "2. Observability: logs, metrics, traces",
      html: `
<p>You can't fix what you can't see. Observability rests on three signals (Google SRE): <strong>logs</strong> record discrete events with context; <strong>metrics</strong> aggregate numbers over time (request rate, error rate, latency percentiles); <strong>traces</strong> follow one request across services. Track the "golden signals" — latency, traffic, errors, saturation — and alert on symptoms users feel, not every internal blip.</p>
<p>ML services need <em>extra</em> signals beyond standard web metrics: prediction distributions, input feature distributions, confidence scores, and business KPIs the model is supposed to move. Log inputs and outputs (privacy permitting) so you can debug and, crucially, detect drift.</p>`
    },
    {
      title: "3. The ML-specific problem: drift",
      html: `
<p>Traditional software fails loudly — it throws errors. ML systems fail <em>silently</em>: the code runs fine, but predictions quietly get worse because the world changed. Two kinds:</p>
<ul>
<li><strong>Data drift (covariate shift)</strong>: the input distribution \\(P(X)\\) changes — new user behavior, a sensor recalibration, a pandemic. The model sees inputs unlike its training data.</li>
<li><strong>Concept drift</strong>: the relationship \\(P(Y\\mid X)\\) changes — what predicted churn last year no longer does. The mapping itself moved.</li>
</ul>
<p>Detect drift by monitoring input and prediction distributions over time (population stability index, KS tests, or tools like Evidently) and, where you get delayed ground truth, tracking live accuracy. Respond with a strategy decided <em>in advance</em>: alert thresholds, scheduled or triggered retraining, and a rollback plan. A model is not 'done' at deployment — it's the start of a maintenance relationship.</p>`
    },
    {
      title: "4. CI/CD & reproducibility for ML",
      html: `
<p>ML reproducibility is harder than software's: you must version not just code but <strong>data, model artifacts, and configuration</strong>. Pin dependencies, set seeds, and record the exact data snapshot and hyperparameters for every model (experiment trackers like MLflow or Weights &amp; Biases do this). <strong>CI/CD</strong> for ML runs tests on data validation and model behavior (not just unit tests), builds the container, and deploys — ideally with a canary or shadow phase where the new model runs alongside the old before taking full traffic. The goal: any model in production can be traced back to the exact code, data, and config that produced it.</p>`
    }
  ],
  playground: {
    title: "Detect data drift with a statistical test",
    description: "Drift detection is the heartbeat of ML monitoring. Here, a two-sample Kolmogorov–Smirnov test flags when incoming data has shifted away from the training distribution — the exact signal that should trigger an alert.",
    code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(0)

# reference = the feature distribution the model was trained on
reference = rng.normal(loc=50, scale=10, size=1000)

ALPHA = 0.01   # drift threshold; stricter than 0.05 to cut false alarms
def check_drift(new_batch, name):
    ks_stat, p = stats.ks_2samp(reference, new_batch)
    flag = "DRIFT DETECTED - alert!" if p < ALPHA else "ok (no drift)"
    print(f"{name:>18}: KS={ks_stat:.3f}  p={p:.4f}  -> {flag}")

# three incoming production batches
check_drift(rng.normal(50, 10, 500), "same distribution")   # no drift
check_drift(rng.normal(58, 10, 500), "shifted mean")        # data drift
check_drift(rng.normal(50, 22, 500), "widened variance")    # data drift

print("\\nThe KS test compares live inputs against the training distribution.")
print("A small p-value means the input distribution moved — your model is")
print("now seeing data unlike what it learned from. Monitor this per feature.")`
  },
  lab: {
    title: "Deploy and monitor your service",
    context: "Deploy the FastAPI + frontend system you've built.",
    steps: [
      "Write a production Dockerfile (pinned deps, slim base, uvicorn). Deploy to a managed platform (Cloud Run/Fly/Railway).",
      "Add structured logging and expose latency/error metrics. Configure health and readiness endpoints.",
      "Simulate drift: feed shifted inputs and implement a KS-test or PSI drift monitor that alerts.",
      "Set up a minimal CI pipeline (GitHub Actions) that runs tests and builds the image on push.",
      "Write a runbook: what to do when latency spikes, errors climb, or drift fires."
    ],
    deliverable: "A deployed, monitored service with a drift detector, a CI pipeline, and an incident runbook."
  },
  assignment: {
    prompt: "Write a monitoring & maintenance plan for a deployed forecasting model: which signals you track, drift-detection method and thresholds, retraining triggers, rollback procedure, and how you ensure any production model is reproducible.",
    rubric: [
      ["Observability", "Tracks appropriate system AND ML-specific signals."],
      ["Drift", "Detection method, thresholds, and response are concrete and justified."],
      ["Lifecycle", "Retraining triggers and rollback are specified in advance."],
      ["Reproducibility", "Versioning of code, data, and config is addressed."]
    ]
  },
  quiz: [
    { prompt: "Docker primarily solves which problem?",
      options: ["Slow model training", "'Works on my machine' — packaging code, deps, and runtime so it runs identically anywhere", "Data drift", "Overfitting"],
      answer: 1,
      explanation: "A container image bundles everything the app needs, giving reproducible environments across dev, CI, and production." },
    { prompt: "Concept drift specifically means:",
      options: ["The input distribution P(X) changes", "The relationship P(Y|X) changes — the same inputs now map to different outputs", "The server ran out of memory", "The code has a bug"],
      answer: 1,
      explanation: "Concept drift is a change in the input→output mapping itself. (Data drift is a change in P(X) alone.) Both silently degrade a model." },
    { prompt: "ML systems are dangerous to operate because they often fail:",
      options: ["Loudly with clear errors", "Silently — the code runs fine but predictions degrade as the world shifts", "Only during training", "Only on GPUs"],
      answer: 1,
      explanation: "Unlike typical software, a drifting model throws no error; it just gets quietly worse. That's why drift monitoring is essential." },
    { prompt: "For ML reproducibility you must version:",
      options: ["Only the code", "Code, data snapshot, model artifacts, AND configuration/hyperparameters", "Only the model file", "Only the Dockerfile"],
      answer: 1,
      explanation: "A model is a function of code + data + config. Reproducing it requires versioning all three, which is what experiment trackers capture." }
  ],
  readings: [
    ["Google — MLOps: Continuous delivery and automation pipelines in ML", "https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning"],
    ["Docker — Get started / build an image", "https://docs.docker.com/get-started/"],
    ["Evidently AI — Data drift detection docs", "https://docs.evidentlyai.com/"]
  ],
  sources: [
    ["Beyer et al. — Google Site Reliability Engineering (Monitoring, Golden Signals)", "https://sre.google/sre-book/monitoring-distributed-systems/"],
    ["Sculley et al. (2015) — Hidden Technical Debt in Machine Learning Systems", "https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html"],
    ["Breck et al. (2017) — The ML Test Score: rubric for ML production readiness", "https://research.google/pubs/pub46555/"]
  ]
},

/* ======================================================================
   MODULE 14 — DAY 14
   ====================================================================== */
{
  id: "capstone",
  day: "Day 14",
  track: "capstone",
  title: "Capstone: End-to-End AI Forecasting System",
  hours: "6+ hrs",
  summary: "Integrate everything into one deployed application: a forecasting model (classical, ML, or foundation) served by a FastAPI backend, optionally augmented with a RAG explainer, behind a React/Next.js UI, deployed and monitored. This is the portfolio piece.",
  objectives: [
    "Integrate a full pipeline: data → model → API → frontend → deployment → monitoring.",
    "Make defensible engineering choices at each layer and document the trade-offs.",
    "Ship a deployed, working application with honest evaluation and observability.",
    "Write it up so a reviewer understands what you built, why, and how well it works."
  ],
  lessons: [
    {
      title: "1. Scoping a capstone that actually ships",
      html: `
<p>The failure mode of capstones is over-scoping. A great project is <em>small, complete, and honest</em> — a thin vertical slice through every layer, working end to end, beats an ambitious model that never leaves a notebook. Pick a forecasting problem you find genuinely interesting (energy demand, crypto/stock ranges with heavy caveats, web traffic, retail, your own tracked data) and commit to shipping the whole pipeline for it.</p>
<p>Define success upfront: a baseline to beat, a primary metric, and a definition of 'done' for the app (a user can enter data and get a forecast with uncertainty, deployed at a URL). Everything you build should serve that slice.</p>`
    },
    {
      title: "2. The reference architecture",
      html: `
<p>Assemble the pieces from the last two weeks:</p>
<ul>
<li><strong>Model (Modules 7–9)</strong>: pick classical (AutoARIMA/ETS), ML (LightGBM), or a foundation model (Chronos/TimesFM) — benchmark at least two and justify your choice. Produce <em>probabilistic</em> forecasts.</li>
<li><strong>Backend (Module 10)</strong>: FastAPI service, typed and validated, loading the model once, with /health and latency you've measured.</li>
<li><strong>RAG explainer (Module 11, optional)</strong>: an LLM endpoint that explains the forecast or answers questions grounded in your methodology docs.</li>
<li><strong>Frontend (Module 12)</strong>: Next.js UI with input, a forecast chart with intervals, and graceful loading/error states.</li>
<li><strong>Deployment & monitoring (Module 13)</strong>: containerized, deployed to a URL, with logging and a drift monitor.</li>
</ul>
<p>Keep the interfaces clean — the model exposes a predict() function, the API wraps it, the frontend calls the API. Loose coupling is what lets you swap the model later without rewriting the app.</p>`
    },
    {
      title: "3. Documentation & honest evaluation",
      html: `
<p>What separates a portfolio piece from a toy is the writeup. Your README/report should state: the problem and why it matters, your data and its limitations, the models you compared and the numbers (against baselines, with time-aware validation), the architecture and key decisions, how uncertainty is communicated, and — crucially — <strong>limitations and failure modes</strong>. Include a model card.</p>
<p>Be honest about what doesn't work. A capstone that says 'the foundation model beat my LightGBM on 3 of 5 series but is slower and I'd deploy LightGBM for cost reasons' demonstrates far more engineering maturity than one claiming everything is perfect. Reviewers and interviewers can tell the difference instantly.</p>`
    }
  ],
  playground: {
    title: "The end-to-end pipeline, in miniature",
    description: "A complete forecast pipeline in one runnable script — features → model → forecast → prediction interval → a predict() function ready to wrap in FastAPI. This is the capstone's spine, stripped to its essence.",
    code: `import numpy as np
from sklearn.ensemble import GradientBoostingRegressor

rng = np.random.default_rng(0)

# 1) data
t = np.arange(400)
y = 50 + 0.03*t + 8*np.sin(2*np.pi*t/24) + rng.normal(0, 2, 400)

# 2) leakage-safe features
def features(series, i, lags=(1,2,3,24)):
    return [series[i-l] for l in lags] + [series[i-24:i].mean()]

def build(series, lags=(1,2,3,24)):
    start = max(lags); X, Y = [], []
    for i in range(start, len(series)-1):
        X.append(features(series, i, lags)); Y.append(series[i+1])
    return np.array(X), np.array(Y)

X, Y = build(y)
split = int(0.85*len(X))
# 3) model + residual-based prediction interval
model = GradientBoostingRegressor(random_state=0).fit(X[:split], Y[:split])
resid = Y[:split] - model.predict(X[:split])
sigma = resid.std()

# 4) the predict() function you'd serve behind FastAPI
def predict_next(series):
    x = np.array(features(series, len(series)-1)).reshape(1, -1)
    mean = float(model.predict(x)[0])
    return {"forecast": round(mean, 2),
            "lower_90": round(mean - 1.64*sigma, 2),
            "upper_90": round(mean + 1.64*sigma, 2)}

# 5) demo
out = predict_next(y[:380])
print("next-step forecast with 90% interval:")
print(f"  point: {out['forecast']}")
print(f"  90% interval: [{out['lower_90']}, {out['upper_90']}]")
print("\\nWrap predict_next() in a FastAPI /predict endpoint, chart the")
print("interval in Next.js, containerize, deploy, monitor -> capstone.")`
  },
  lab: {
    title: "Build and ship the capstone",
    context: "One integrated, deployed application.",
    steps: [
      "Scope it to a thin, complete slice. Write the success definition and baseline first.",
      "Build and benchmark ≥2 forecasting approaches with time-aware validation; produce probabilistic forecasts.",
      "Wrap the best model in a FastAPI service (validated, /health, measured latency). Optionally add a RAG explainer.",
      "Build the Next.js UI: input, forecast chart with intervals, graceful states. Keep secrets server-side.",
      "Containerize, deploy to a public URL, add logging + a drift monitor. Write the README/report and model card."
    ],
    deliverable: "A deployed app at a live URL, the source repo, a README/report with benchmarks and honest limitations, and a model card."
  },
  assignment: {
    prompt: "Write the capstone report (1200–1800 words): problem & motivation, data & limitations, model comparison with metrics vs. baselines, architecture and key decisions, evaluation, and a candid limitations/future-work section.",
    rubric: [
      ["Completeness", "Every layer (data→model→API→UI→deploy→monitor) is present and works end to end."],
      ["Rigor", "Model comparison uses time-aware validation and beats stated baselines; uncertainty is quantified."],
      ["Engineering", "Clean interfaces, validation, deployment, and monitoring are real, not sketched."],
      ["Honesty", "Limitations and failure modes are stated clearly; a model card is included."]
    ]
  },
  quiz: [
    { prompt: "The most common way capstones fail is:",
      options: ["Too simple a model", "Over-scoping — an ambitious model that never becomes a working, deployed app", "Using FastAPI", "Writing a README"],
      answer: 1,
      explanation: "A small, complete, deployed slice beats an ambitious notebook. Scope to a thin vertical slice through every layer and ship it." },
    { prompt: "Keeping the model behind a clean predict() function that the API wraps gives you:",
      options: ["Higher accuracy", "Loose coupling — you can swap the model later without rewriting the app", "Faster training", "Automatic deployment"],
      answer: 1,
      explanation: "Clean interfaces decouple layers. The frontend calls the API, the API calls predict(); you can replace the model without touching the rest." },
    { prompt: "In the capstone writeup, stating that you'd deploy LightGBM over a foundation model for cost reasons demonstrates:",
      options: ["Weak results", "Engineering maturity — reasoning about real trade-offs, not just chasing a metric", "That the project failed", "A lack of understanding"],
      answer: 1,
      explanation: "Honest trade-off reasoning (accuracy vs. cost vs. latency) is exactly the judgment that distinguishes a real engineer from a benchmark-chaser." },
    { prompt: "Forecasts served to users should include:",
      options: ["Only a single point number", "Uncertainty (prediction intervals), because decisions depend on the range of outcomes", "No evaluation", "The training code"],
      answer: 1,
      explanation: "Point forecasts hide risk. Probabilistic forecasts with intervals let users make informed decisions — and communicate honestly." }
  ],
  readings: [
    ["★ Reference solution — runnable FastAPI + Next.js capstone in this repo (projects/01-forecasting-capstone/)", "https://github.com/luistengonciang/ai-engineering-intensive/tree/main/projects/01-forecasting-capstone"],
    ["Hyndman & Athanasopoulos — Forecasting: Principles and Practice (reference throughout)", "https://otexts.com/fpp3/"],
    ["Full Stack Deep Learning — course (end-to-end ML systems)", "https://fullstackdeeplearning.com/"],
    ["Chip Huyen — Designing Machine Learning Systems (book site)", "https://huyenchip.com/mlbook/"]
  ],
  sources: [
    ["Chip Huyen (2022) — Designing Machine Learning Systems (O'Reilly)", "https://huyenchip.com/mlbook/"],
    ["Sculley et al. (2015) — Hidden Technical Debt in Machine Learning Systems", "https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html"],
    ["Mitchell et al. (2019) — Model Cards for Model Reporting", "https://arxiv.org/abs/1810.03993"]
  ]
},

/* ======================================================================
   MODULE 15 — ADVANCED
   ====================================================================== */
{
  id: "probabilistic-bayesian",
  day: "Advanced · 1",
  track: "advanced",
  title: "Probabilistic & Bayesian Machine Learning",
  hours: "6+ hrs",
  summary: "Reason about uncertainty properly: treat parameters as distributions, update beliefs with Bayes' rule, approximate intractable posteriors with MCMC and variational inference, and make calibrated decisions. A natural companion to a Probabilistic ML course.",
  objectives: [
    "State Bayes' rule and derive a conjugate posterior (Beta–Bernoulli).",
    "Distinguish MLE, MAP, and the full posterior, and explain the posterior predictive distribution.",
    "Explain why exact inference is intractable and how MCMC and variational inference approximate it.",
    "Connect calibration, proper scoring rules, and decision theory to real choices."
  ],
  lessons: [
    {
      title: "1. Bayesian inference: beliefs as distributions",
      html: `
<p>Frequentist ML gives you a single best parameter estimate. The Bayesian view treats parameters \\(\\theta\\) as <em>random variables</em> and reasons about a full distribution over them. Given data \\(D\\), <strong>Bayes' rule</strong> updates a prior belief into a posterior:</p>
<p class="formula">\\( \\underbrace{p(\\theta \\mid D)}_{\\text{posterior}} = \\frac{\\overbrace{p(D \\mid \\theta)}^{\\text{likelihood}}\\;\\overbrace{p(\\theta)}^{\\text{prior}}}{\\underbrace{p(D)}_{\\text{evidence}}} \\)</p>
<p>The <strong>prior</strong> encodes what you believed before seeing data; the <strong>likelihood</strong> says how probable the data are under each \\(\\theta\\); the <strong>posterior</strong> is your updated belief. When prior and likelihood are <strong>conjugate</strong>, the posterior has a closed form. The classic example: a Beta prior on a coin's bias with Bernoulli data gives a Beta posterior — \\(\\text{Beta}(\\alpha, \\beta)\\) after \\(h\\) heads and \\(t\\) tails becomes \\(\\text{Beta}(\\alpha+h, \\beta+t)\\). The posterior sharpens as data accumulates: uncertainty shrinks in a principled, quantified way.</p>`
    },
    {
      title: "2. Point estimates vs. the full posterior",
      html: `
<p>Three things people call "the answer" are different. <strong>MLE</strong> maximizes the likelihood \\(p(D\\mid\\theta)\\) — no prior. <strong>MAP</strong> maximizes the posterior \\(p(\\theta\\mid D)\\) — like MLE with a regularizing prior (an L2 penalty <em>is</em> a Gaussian prior). Both collapse the answer to a single point and throw away uncertainty.</p>
<p>The Bayesian payoff is the <strong>posterior predictive distribution</strong> — you predict a new \\(y\\) by averaging over all plausible parameters, weighted by the posterior:</p>
<p class="formula">\\( p(y \\mid D) = \\int p(y \\mid \\theta)\\, p(\\theta \\mid D)\\, d\\theta \\)</p>
<p>This propagates parameter uncertainty into predictions, so you get honest error bars instead of a false-confidence point. That's exactly what high-stakes decisions (medical, financial, the "should a human confirm this?" question from your MINOR curriculum) need.</p>`
    },
    {
      title: "3. Approximate inference: MCMC & variational",
      html: `
<p>For most interesting models the evidence \\(p(D)=\\int p(D\\mid\\theta)p(\\theta)\\,d\\theta\\) is an intractable integral, so the posterior has no closed form. Two families approximate it.</p>
<p><strong>MCMC</strong> (Markov Chain Monte Carlo) draws samples from the posterior without computing the normalizer. Metropolis–Hastings proposes moves and accepts them with a probability that makes the chain's stationary distribution the posterior; <strong>Hamiltonian Monte Carlo</strong> / NUTS (what PyMC and Stan use) exploits gradients to explore efficiently. MCMC is asymptotically exact but can be slow.</p>
<p><strong>Variational inference</strong> instead turns inference into optimization: pick a simple family \\(q_\\phi(\\theta)\\) and make it as close as possible to the true posterior by maximizing the <strong>ELBO</strong> (evidence lower bound):</p>
<p class="formula">\\( \\text{ELBO}(\\phi) = \\mathbb{E}_{q_\\phi}[\\log p(D,\\theta)] - \\mathbb{E}_{q_\\phi}[\\log q_\\phi(\\theta)] \\)</p>
<p>VI is fast and scalable (it powers VAEs, Module 17) but only approximate — it can underestimate variance. The MCMC-vs-VI choice is accuracy vs. speed.</p>`
    },
    {
      title: "4. Calibration & decision theory",
      html: `
<p>A probability is only useful if it's <strong>calibrated</strong>: among all the times a model says "80%," the event should happen about 80% of the time. Calibration is a property of <em>many</em> predictions over a population, not a single one — and modern neural nets are often badly overconfident (Guo et al., 2017), fixable with temperature scaling. Measure it with reliability diagrams and <strong>proper scoring rules</strong> (Brier score, log loss) that can't be gamed by lying about confidence.</p>
<p>Bayesian decision theory closes the loop: given a posterior and a <strong>loss/utility</strong> for each action–outcome pair, choose the action minimizing <em>expected</em> loss. This is why the probability and the cost of being wrong must be reasoned about together — a well-calibrated 5% risk means very different actions for a spam filter versus a cancer screen.</p>`
    }
  ],
  playground: {
    title: "Bayesian updating, live — the Beta–Bernoulli posterior",
    description: "Watch a posterior belief about a coin's bias sharpen as evidence arrives. Conjugate updating in pure NumPy: start from a prior, feed flips, and read the posterior mean and 95% credible interval after each batch.",
    code: `import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
true_bias = 0.7                      # the coin we're trying to learn (unknown to us)

# prior: Beta(2,2) — mild belief the coin is roughly fair
alpha, beta = 2.0, 2.0
print(f"{'flips':>6} | {'post. mean':>10} | {'95% credible interval':>24}")
print("-" * 48)
print(f"{0:>6} | {alpha/(alpha+beta):>10.3f} | prior Beta(2,2)")

flips_seen = 0
for batch in [5, 10, 25, 60, 150]:
    new = rng.binomial(1, true_bias, batch - flips_seen)
    h, t = new.sum(), len(new) - new.sum()
    alpha += h; beta += t                       # conjugate update
    flips_seen = batch
    lo, hi = stats.beta.ppf([0.025, 0.975], alpha, beta)
    mean = alpha / (alpha + beta)
    print(f"{batch:>6} | {mean:>10.3f} | [{lo:.3f}, {hi:.3f}]")

print(f"\\ntrue bias = {true_bias}. The posterior mean converges to it and the")
print("credible interval tightens — uncertainty shrinking, quantified.")`
  },
  lab: {
    title: "Bayesian vs. frequentist A/B test",
    context: "Use PyMC (or NumPyro). Compare to a classical hypothesis test.",
    steps: [
      "Simulate an A/B test with a small, realistic effect. Run a frequentist test (two-proportion z-test) and report the p-value and CI.",
      "Build a Bayesian model in PyMC: Beta priors on each conversion rate, Bernoulli likelihood; sample the posterior with NUTS.",
      "Report P(B > A) and the posterior distribution of the lift directly — the quantity a stakeholder actually asked for.",
      "Vary the prior and sample size; observe how prior strength matters when data is scarce and washes out when data is plentiful.",
      "Check MCMC diagnostics (R-hat, trace plots) and explain what a bad R-hat would mean."
    ],
    deliverable: "A notebook comparing frequentist vs. Bayesian conclusions, a posterior plot of the lift, P(B>A), and MCMC convergence diagnostics."
  },
  assignment: {
    prompt: "Derive the Beta–Bernoulli posterior from prior and likelihood by hand. Then write 400 words explaining the difference between a 95% credible interval and a 95% confidence interval — what each actually claims.",
    rubric: [
      ["Derivation", "Posterior derived correctly, conjugacy shown explicitly."],
      ["Concepts", "Credible vs. confidence interval distinction is precise and correct."],
      ["Uncertainty", "Explains how the posterior encodes and updates uncertainty."],
      ["Judgment", "Notes when priors matter and when they wash out."]
    ]
  },
  quiz: [
    { prompt: "The posterior is proportional to:",
      options: ["prior ÷ likelihood", "likelihood × prior", "likelihood ÷ evidence", "prior × evidence"],
      answer: 1,
      explanation: "Bayes' rule: posterior ∝ likelihood × prior. The evidence p(D) is just the normalizing constant." },
    { prompt: "A 95% credible interval means:",
      options: ["95% of repeated intervals would contain the parameter", "Given the data and prior, there's a 95% probability the parameter lies in this interval", "The estimate is 95% accurate", "95% of the data falls in it"],
      answer: 1,
      explanation: "A credible interval makes a direct probability statement about the parameter given the data — unlike a frequentist confidence interval, which is about the procedure over repeated sampling." },
    { prompt: "MAP estimation differs from MLE by:",
      options: ["Using a test set", "Incorporating a prior (which acts like regularization)", "Being always more accurate", "Requiring MCMC"],
      answer: 1,
      explanation: "MAP maximizes the posterior = likelihood × prior. The prior regularizes — e.g., a Gaussian prior corresponds to L2 weight decay." },
    { prompt: "Variational inference approximates the posterior by:",
      options: ["Drawing exact samples", "Turning inference into optimization — maximizing the ELBO over a simple distribution family", "Computing the exact integral", "Ignoring the prior"],
      answer: 1,
      explanation: "VI fits a tractable q(θ) to the true posterior by maximizing the evidence lower bound. Fast and scalable, but only approximate (can underestimate variance)." }
  ],
  readings: [
    ["Kevin Murphy — Probabilistic Machine Learning (free book series)", "https://probml.github.io/pml-book/"],
    ["PyMC — official documentation & examples", "https://www.pymc.io/welcome.html"],
    ["Betancourt — A Conceptual Introduction to Hamiltonian Monte Carlo", "https://arxiv.org/abs/1701.02434"]
  ],
  sources: [
    ["Gelman et al. — Bayesian Data Analysis (3rd ed., free PDF)", "http://www.stat.columbia.edu/~gelman/book/"],
    ["Blei, Kucukelbir & McAuliffe (2017) — Variational Inference: A Review for Statisticians", "https://arxiv.org/abs/1601.00670"],
    ["Guo et al. (2017) — On Calibration of Modern Neural Networks", "https://arxiv.org/abs/1706.04599"]
  ]
},

/* ======================================================================
   MODULE 16 — ADVANCED
   ====================================================================== */
{
  id: "reinforcement-learning",
  day: "Advanced · 2",
  track: "advanced",
  title: "Reinforcement Learning",
  hours: "6+ hrs",
  summary: "Learning by interaction: Markov decision processes, value functions and the Bellman equation, tabular Q-learning, and deep RL (DQN, policy gradients, PPO) — plus the RLHF connection that aligns modern LLMs.",
  objectives: [
    "Formalize sequential decision-making as a Markov Decision Process.",
    "Derive the Bellman equation and explain value iteration and Q-learning.",
    "Explain the exploration–exploitation trade-off and ε-greedy strategies.",
    "Describe DQN and policy-gradient/PPO methods, and RL's role in aligning LLMs (RLHF)."
  ],
  lessons: [
    {
      title: "1. The RL problem & MDPs",
      html: `
<p>RL is learning what to do — mapping situations to actions — to maximize a reward signal, by <em>interacting</em> with an environment rather than learning from a fixed labeled dataset. The formalism is the <strong>Markov Decision Process</strong>: states \\(s\\), actions \\(a\\), transition dynamics \\(P(s'\\mid s,a)\\), reward \\(R(s,a)\\), and a discount factor \\(\\gamma\\in[0,1)\\). The agent follows a <strong>policy</strong> \\(\\pi(a\\mid s)\\) and seeks to maximize the expected <strong>return</strong> (discounted cumulative reward):</p>
<p class="formula">\\( G_t = \\sum_{k=0}^{\\infty} \\gamma^k R_{t+k+1} \\)</p>
<p>The <strong>Markov property</strong> — the future depends only on the current state, not the full history — is what makes the problem tractable. The central tension is <strong>exploration vs. exploitation</strong>: exploit what you know gives reward, or explore to discover something better. Unlike supervised learning, the agent's actions affect the data it sees next.</p>`
    },
    {
      title: "2. Value functions & the Bellman equation",
      html: `
<p>The <strong>state-value</strong> \\(V^\\pi(s)\\) is the expected return from \\(s\\) under \\(\\pi\\); the <strong>action-value</strong> \\(Q^\\pi(s,a)\\) is the expected return from taking \\(a\\) in \\(s\\) then following \\(\\pi\\). Both satisfy a recursive consistency condition — the <strong>Bellman equation</strong>:</p>
<p class="formula">\\( Q^*(s,a) = \\mathbb{E}\\big[\\, R + \\gamma \\max_{a'} Q^*(s', a') \\,\\big] \\)</p>
<p>The optimal value of a state-action equals the immediate reward plus the discounted best value achievable next. When you know the dynamics, <strong>value iteration</strong> applies this update until convergence. When you don't, <strong>Q-learning</strong> learns from experience with a temporal-difference update — an <em>off-policy</em> method that learns the optimal \\(Q\\) while behaving with exploration:</p>
<p class="formula">\\( Q(s,a) \\leftarrow Q(s,a) + \\alpha\\big[\\, r + \\gamma \\max_{a'} Q(s',a') - Q(s,a) \\,\\big] \\)</p>`
    },
    {
      title: "3. Deep RL: DQN, policy gradients, PPO",
      html: `
<p>Tabular Q-learning needs a table entry per state; real problems (pixels, continuous states) have too many. <strong>Deep Q-Networks</strong> (Mnih et al., 2015) approximate \\(Q(s,a)\\) with a neural net and made two tricks essential for stability: an <strong>experience replay</strong> buffer (break correlation between consecutive samples) and a slowly-updated <strong>target network</strong> (stabilize the moving prediction target). DQN reached human-level play on Atari from raw pixels.</p>
<p><strong>Policy-gradient</strong> methods instead optimize the policy directly, adjusting parameters to increase the probability of high-return actions — essential for continuous action spaces. <strong>PPO</strong> (Schulman et al., 2017) is the workhorse: it takes improvement steps while a clipped objective prevents the policy from changing too much at once, giving stable, reliable training. PPO is the default for most modern applied RL.</p>`
    },
    {
      title: "4. RL for LLM alignment (RLHF)",
      html: `
<p>The reason RL matters even if you never build a game agent: it's how modern LLMs are aligned. <strong>RLHF</strong> (RL from Human Feedback) fine-tunes a language model to human preferences by (1) collecting human rankings of model outputs, (2) training a <em>reward model</em> to predict those preferences, and (3) using PPO to optimize the LLM against that reward while a KL penalty keeps it close to the original model. This is what turned raw next-token predictors into helpful assistants.</p>
<p>RL is powerful but notoriously finicky: reward misspecification leads to <strong>reward hacking</strong> (the agent games the metric), sample efficiency is poor, and training is unstable. Reward design and careful evaluation are most of the real work — a lesson that transfers directly from game agents to aligning LLMs.</p>`
    }
  ],
  playground: {
    title: "Tabular Q-learning on a gridworld",
    description: "Train an agent from scratch to navigate a grid to a goal, using nothing but the Q-learning update. Watch reward climb across episodes, then read the greedy policy it discovered — arrows pointing the way home.",
    code: `import numpy as np
rng = np.random.default_rng(0)

# 4x4 grid; start top-left (0), goal bottom-right (15). Actions: 0=up 1=right 2=down 3=left
N = 4; GOAL = 15
def step(s, a):
    r, c = divmod(s, N)
    if a == 0: r = max(0, r-1)
    elif a == 1: c = min(N-1, c+1)
    elif a == 2: r = min(N-1, r+1)
    elif a == 3: c = max(0, c-1)
    ns = r*N + c
    return ns, (10.0 if ns == GOAL else -0.1), ns == GOAL

Q = np.zeros((N*N, 4)); alpha, gamma, eps = 0.1, 0.95, 0.2
returns = []
for ep in range(1500):
    s, done, total = 0, False, 0
    for _ in range(50):
        a = rng.integers(4) if rng.random() < eps else int(Q[s].argmax())  # ε-greedy
        ns, r, done = step(s, a)
        Q[s, a] += alpha * (r + gamma * Q[ns].max() - Q[s, a])              # Q-update
        s = r + total; total += r; s = ns
        if done: break
    returns.append(total)

print("avg return, first 100 episodes:", round(np.mean(returns[:100]), 2))
print("avg return, last  100 episodes:", round(np.mean(returns[-100:]), 2))
arrows = ['^','>','v','<']
print("\\nlearned greedy policy (G = goal):")
for r in range(N):
    row = ''
    for c in range(N):
        s = r*N + c
        row += ' G ' if s == GOAL else f' {arrows[int(Q[s].argmax())]} '
    print(row)
print("\\nThe agent learned a path to the goal purely from reward — no labels.")`
  },
  lab: {
    title: "From tabular Q-learning to DQN",
    context: "Use Gymnasium (the maintained successor to OpenAI Gym).",
    steps: [
      "Solve FrozenLake with tabular Q-learning; plot the learning curve and inspect the learned policy.",
      "Implement ε-greedy with a decaying ε; show how exploration schedule affects convergence.",
      "Move to CartPole and implement a DQN in PyTorch with experience replay and a target network.",
      "Ablate the DQN tricks: remove replay, then remove the target net, and observe training instability.",
      "Write down where reward shaping helped or introduced unintended behavior."
    ],
    deliverable: "Learning curves for tabular Q-learning and DQN, a DQN ablation showing the effect of replay/target networks, and notes on exploration and reward design."
  },
  assignment: {
    prompt: "Write the Q-learning update rule and explain each term. Then explain, in 400 words, why DQN needs experience replay and a target network, and what fails without them.",
    rubric: [
      ["Bellman/TD", "Q-learning update written correctly with each term explained."],
      ["Stability", "Correctly explains the role of replay and target networks."],
      ["Failure modes", "Describes what instability arises without the tricks."],
      ["On/off-policy", "Correctly identifies Q-learning as off-policy and why."]
    ]
  },
  quiz: [
    { prompt: "The Markov property in an MDP means:",
      options: ["Rewards are always positive", "The future depends only on the current state, not the full history", "The policy is deterministic", "There are finitely many actions"],
      answer: 1,
      explanation: "Markov = memoryless: the next state/reward depend only on the current state and action. This is what makes value functions well-defined." },
    { prompt: "The exploration–exploitation trade-off is about:",
      options: ["Choosing a learning rate", "Balancing trying new actions to gain information vs. taking known-good actions for reward", "Whether to use a neural net", "Discounting future rewards"],
      answer: 1,
      explanation: "Always exploiting can trap you in a suboptimal habit; always exploring wastes reward. ε-greedy is the simplest balance." },
    { prompt: "DQN's experience replay buffer primarily:",
      options: ["Speeds up the GPU", "Breaks correlation between consecutive samples, stabilizing training", "Replaces the reward function", "Removes the need for exploration"],
      answer: 1,
      explanation: "Sampling random past transitions decorrelates the training data (which is highly correlated in sequential RL), which stabilizes the neural-net updates." },
    { prompt: "RLHF aligns an LLM by:",
      options: ["Retraining it from scratch on new text", "Training a reward model from human preferences, then optimizing the LLM against it with PPO (plus a KL penalty)", "Using supervised learning only", "Removing the transformer"],
      answer: 1,
      explanation: "RLHF learns a reward model from human rankings and uses PPO to push the LLM toward preferred outputs while a KL term keeps it near the base model." }
  ],
  readings: [
    ["Sutton & Barto — Reinforcement Learning: An Introduction (free 2nd ed.)", "http://incompleteideas.net/book/the-book-2nd.html"],
    ["OpenAI — Spinning Up in Deep RL", "https://spinningup.openai.com/en/latest/"],
    ["Gymnasium — official documentation", "https://gymnasium.farama.org/"]
  ],
  sources: [
    ["Mnih et al. (2015) — Human-level control through deep reinforcement learning (DQN)", "https://www.nature.com/articles/nature14236"],
    ["Schulman et al. (2017) — Proximal Policy Optimization Algorithms (PPO)", "https://arxiv.org/abs/1707.06347"],
    ["Christiano et al. (2017) — Deep RL from Human Preferences (RLHF)", "https://arxiv.org/abs/1706.03741"]
  ]
},

/* ======================================================================
   MODULE 17 — ADVANCED
   ====================================================================== */
{
  id: "generative-models",
  day: "Advanced · 3",
  track: "advanced",
  title: "Generative Models: VAEs, GANs & Diffusion",
  hours: "6+ hrs",
  summary: "How machines learn to create. Latent-variable models and the VAE's ELBO, the adversarial game of GANs, and diffusion models — the forward-noising / reverse-denoising process behind modern image generation.",
  objectives: [
    "State the goal of generative modeling and the role of latent variables.",
    "Derive the VAE objective (ELBO) and explain the reparameterization trick.",
    "Explain the GAN minimax game and failure modes like mode collapse.",
    "Describe the diffusion forward/reverse process and why it dominates image generation."
  ],
  lessons: [
    {
      title: "1. What generative modeling is",
      html: `
<p>Discriminative models learn \\(p(y\\mid x)\\) — a label given an input. <strong>Generative models</strong> learn the data distribution \\(p(x)\\) itself, so you can <em>sample new data</em> that looks like the training set: images, audio, molecules, text. The usual strategy is a <strong>latent-variable model</strong>: assume each observation \\(x\\) is generated from a low-dimensional latent code \\(z\\) drawn from a simple prior (e.g., a Gaussian), passed through a learned decoder \\(p_\\theta(x\\mid z)\\). Generating a sample is then: draw \\(z\\), decode it. The three dominant families — VAEs, GANs, diffusion — are three different answers to how you learn that mapping when you never observe \\(z\\).</p>`
    },
    {
      title: "2. Variational Autoencoders",
      html: `
<p>A <strong>VAE</strong> (Kingma & Welling, 2013) pairs a decoder \\(p_\\theta(x\\mid z)\\) with an <strong>encoder</strong> \\(q_\\phi(z\\mid x)\\) that infers the latent code for a given input. It's trained by maximizing the ELBO (the same bound from Module 15):</p>
<p class="formula">\\( \\mathcal{L} = \\underbrace{\\mathbb{E}_{q_\\phi(z\\mid x)}[\\log p_\\theta(x\\mid z)]}_{\\text{reconstruction}} - \\underbrace{D_{\\mathrm{KL}}\\!\\big(q_\\phi(z\\mid x)\\,\\|\\,p(z)\\big)}_{\\text{regularizer}} \\)</p>
<p>The first term forces good reconstructions; the KL term pulls the encoded distribution toward the prior so the latent space is smooth and samplable. The key engineering trick is the <strong>reparameterization trick</strong>: to backpropagate through the random sampling of \\(z\\), write \\(z = \\mu_\\phi(x) + \\sigma_\\phi(x)\\odot\\epsilon\\) with \\(\\epsilon\\sim\\mathcal{N}(0,I)\\) — moving the randomness to \\(\\epsilon\\) so gradients flow through \\(\\mu\\) and \\(\\sigma\\). VAEs give smooth, interpretable latent spaces but tend to produce slightly blurry samples.</p>`
    },
    {
      title: "3. GANs: the adversarial game",
      html: `
<p>A <strong>GAN</strong> (Goodfellow et al., 2014) skips likelihoods entirely and pits two networks against each other. A <strong>generator</strong> \\(G\\) maps noise to fake samples; a <strong>discriminator</strong> \\(D\\) tries to tell real from fake. They play a minimax game:</p>
<p class="formula">\\( \\min_G \\max_D \\; \\mathbb{E}_{x}[\\log D(x)] + \\mathbb{E}_{z}[\\log(1 - D(G(z)))] \\)</p>
<p>As \\(D\\) gets better at spotting fakes, \\(G\\) is pushed to produce more realistic ones, until fakes are indistinguishable from real. GANs produce sharp, striking images but are notoriously hard to train: <strong>mode collapse</strong> (the generator produces only a few varieties), oscillation, and non-convergence are common. They dominated image generation from ~2015 until diffusion overtook them.</p>`
    },
    {
      title: "4. Diffusion models",
      html: `
<p><strong>Diffusion models</strong> (Ho et al., 2020, DDPM) now power most state-of-the-art image generators. The idea is beautifully simple. A fixed <strong>forward process</strong> gradually adds Gaussian noise to data over \\(T\\) steps until it's pure noise. A neural network then learns the <strong>reverse process</strong>: at each step, predict and remove a bit of noise, walking backwards from noise to a clean sample.</p>
<p>Training reduces to a simple denoising objective — predict the noise added at a random step — which is far more stable than adversarial training. Generation starts from random noise and iteratively denoises. The cost is speed (many sequential steps), addressed by <strong>latent diffusion</strong> (Rombach et al., 2022, the basis of Stable Diffusion), which runs the process in a compressed latent space, and by faster samplers. Text-to-image works by conditioning the denoiser on a text embedding. Diffusion won because it combines GAN-level sample quality with stable, likelihood-grounded training.</p>`
    }
  ],
  playground: {
    title: "The diffusion forward process, step by step",
    description: "Diffusion's core is a fixed noising schedule. Here we take clean 2D points and watch them dissolve into pure Gaussian noise over T steps — then confirm the closed-form jump to any step matches. This is exactly what the reverse network learns to undo.",
    code: `import numpy as np
rng = np.random.default_rng(0)

# clean data: points on a ring (a simple 2D distribution)
theta = rng.uniform(0, 2*np.pi, 400)
x0 = np.stack([np.cos(theta), np.sin(theta)], axis=1)

T = 40
betas = np.linspace(1e-4, 0.06, T)          # variance schedule
alphas = 1 - betas
albar = np.cumprod(alphas)                    # cumulative product

def spread(x): return float(np.mean(np.linalg.norm(x, axis=1)))

print(f"{'step':>4} | {'avg radius':>10} | signal retained sqrt(albar)")
print("-" * 46)
x = x0.copy()
for t in range(T):
    # forward step: x_t = sqrt(1-beta)*x_{t-1} + sqrt(beta)*noise
    x = np.sqrt(alphas[t]) * x + np.sqrt(betas[t]) * rng.normal(size=x.shape)
    if t in (0, 9, 19, 29, 39):
        print(f"{t+1:>4} | {spread(x):>10.3f} | {np.sqrt(albar[t]):.3f}")

# --- visualize the ring dissolving into noise ---
import matplotlib.pyplot as plt
snaps = [0, 10, 20, 39]
fig, axes = plt.subplots(1, 4, figsize=(9, 2.6))
xv = x0.copy()
prev = 0
for ax, s in zip(axes, snaps):
    while prev <= s:
        xv = np.sqrt(alphas[prev]) * xv + np.sqrt(betas[prev]) * rng.normal(size=xv.shape)
        prev += 1
    ax.scatter(xv[:, 0], xv[:, 1], s=6, color='#7c3aed', alpha=.5)
    ax.set_title(f'step {s+1}'); ax.set_xticks([]); ax.set_yticks([])
    ax.set_xlim(-3, 3); ax.set_ylim(-3, 3)
fig.suptitle('Forward diffusion: a ring dissolving into Gaussian noise')
plt.tight_layout(); plt.show()

print("\\nSignal fades to ~0, data becomes pure noise. The reverse network")
print("learns to predict the noise at each step and walk this backwards.")`
  },
  lab: {
    title: "Train a generative model on images",
    context: "PyTorch, MNIST or FashionMNIST (small enough to train on CPU/modest GPU).",
    steps: [
      "Implement and train a VAE; visualize reconstructions and samples decoded from random z.",
      "Interpolate between two images in latent space and show the smooth morph — evidence of a structured latent.",
      "Implement a small DCGAN; train it and compare sample sharpness to the VAE. Note any mode collapse.",
      "Implement the diffusion forward process on images; train a small denoiser and sample by reverse diffusion.",
      "Compare all three on sample quality, diversity, and training stability."
    ],
    deliverable: "Samples from a VAE, a GAN, and a diffusion model on the same data, a latent-space interpolation, and a written comparison of quality vs. training difficulty."
  },
  assignment: {
    prompt: "Derive the VAE's ELBO from the marginal log-likelihood and explain the reparameterization trick — why it's needed and how it enables backpropagation through sampling. (~500 words + derivation.)",
    rubric: [
      ["Derivation", "ELBO derived correctly from log p(x), with the KL and reconstruction terms identified."],
      ["Reparameterization", "Correctly explains why sampling blocks gradients and how the trick fixes it."],
      ["Comparison", "Contrasts VAE with GAN and/or diffusion trade-offs accurately."],
      ["Clarity", "A peer could follow the argument."]
    ]
  },
  quiz: [
    { prompt: "A generative model's goal is to:",
      options: ["Predict labels from inputs", "Learn the data distribution p(x) so you can sample new, realistic data", "Cluster the data", "Reduce dimensionality only"],
      answer: 1,
      explanation: "Generative models learn p(x) (often via latent variables), enabling generation of new samples — unlike discriminative models that learn p(y|x)." },
    { prompt: "The reparameterization trick exists to:",
      options: ["Speed up sampling", "Allow gradients to flow through the random sampling of z by writing z = μ + σ·ε", "Remove the KL term", "Replace the decoder"],
      answer: 1,
      explanation: "Sampling is non-differentiable. Rewriting z = μ + σ⊙ε moves randomness to ε, so gradients can propagate through μ and σ during backprop." },
    { prompt: "Mode collapse is a failure mode of:",
      options: ["VAEs", "GANs — the generator produces only a few varieties, ignoring parts of the data distribution", "Diffusion models", "Bayesian inference"],
      answer: 1,
      explanation: "In GANs the generator can win by fooling the discriminator with a narrow set of outputs, collapsing diversity — a classic training pathology." },
    { prompt: "In a diffusion model, the neural network learns to:",
      options: ["Add noise to images", "Reverse the noising process — predict and remove noise step by step, from noise back to a clean sample", "Classify images", "Compress images losslessly"],
      answer: 1,
      explanation: "The forward (noising) process is fixed; the network learns the reverse (denoising) process, generating samples by iteratively denoising from pure noise." }
  ],
  readings: [
    ["Lilian Weng — What are Diffusion Models? (deep-dive blog)", "https://lilianweng.github.io/posts/2021-07-11-diffusion-models/"],
    ["Kingma & Welling — An Introduction to Variational Autoencoders (monograph)", "https://arxiv.org/abs/1906.02691"],
    ["Hugging Face — The Annotated Diffusion Model", "https://huggingface.co/blog/annotated-diffusion"]
  ],
  sources: [
    ["Kingma & Welling (2013) — Auto-Encoding Variational Bayes (VAE)", "https://arxiv.org/abs/1312.6114"],
    ["Goodfellow et al. (2014) — Generative Adversarial Networks", "https://arxiv.org/abs/1406.2661"],
    ["Ho, Jain & Abbeel (2020) — Denoising Diffusion Probabilistic Models", "https://arxiv.org/abs/2006.11239"],
    ["Rombach et al. (2022) — High-Resolution Image Synthesis with Latent Diffusion Models", "https://arxiv.org/abs/2112.10752"]
  ]
},

/* ======================================================================
   MODULE 18 — ADVANCED
   ====================================================================== */
{
  id: "llm-agents",
  day: "Advanced · 4",
  track: "advanced",
  title: "LLM Agents & Tool Use",
  hours: "6+ hrs",
  summary: "Turn a language model into an agent that reasons and acts: chain-of-thought and ReAct, tool use and function calling, and multi-step agents with planning, memory, and reflection — plus their failure modes and guardrails.",
  objectives: [
    "Explain the agent loop: observe → reason → act → observe.",
    "Use chain-of-thought and ReAct prompting to interleave reasoning and actions.",
    "Give an LLM tools via function calling and structured outputs.",
    "Identify agent failure modes and design guardrails and evaluation."
  ],
  lessons: [
    {
      title: "1. From completion to agent",
      html: `
<p>A plain LLM maps a prompt to a completion — one shot, no memory, no ability to act on the world. An <strong>agent</strong> wraps the model in a loop that lets it take actions and observe results: <em>observe</em> the current state, <em>reason</em> about what to do, <em>act</em> (call a tool, run code, query a database), <em>observe</em> the result, and repeat until the task is done. The LLM is the reasoning engine; the scaffolding around it (tools, memory, control flow, stopping criteria) is what makes it an agent. This is the pattern behind coding assistants, research agents, and the tool-using assistants you interact with daily.</p>`
    },
    {
      title: "2. Reasoning: chain-of-thought & ReAct",
      html: `
<p><strong>Chain-of-thought</strong> prompting (Wei et al., 2022) — asking the model to "think step by step" — dramatically improves performance on multi-step reasoning by letting the model externalize intermediate steps instead of jumping to an answer. It's the simplest, highest-leverage prompting technique.</p>
<p><strong>ReAct</strong> (Yao et al., 2022) interleaves <em>reasoning</em> and <em>acting</em>: the model alternates <code>Thought</code> (reason about the situation), <code>Action</code> (call a tool), and <code>Observation</code> (the tool's result), looping until it answers.</p>
<pre><code>Thought: I need the population, then multiply by 2.
Action: search("population of Manila")
Observation: 1.85 million
Thought: Now compute 1.85M × 2.
Action: calculator("1.85e6 * 2")
Observation: 3,700,000
Thought: I have the answer.
Answer: 3.7 million</code></pre>
<p>This grounds reasoning in real tool results, reducing hallucination and enabling tasks a single completion can't do.</p>`
    },
    {
      title: "3. Tool use & function calling",
      html: `
<p>Tools are how an agent affects and senses the world: a calculator, a web search, a code interpreter, a database query, or your RAG retriever from Module 11. Modern LLM APIs support <strong>function calling</strong>: you describe available functions with a JSON schema, and the model — instead of replying in prose — emits a structured request to call one with typed arguments. Your code executes it and returns the result, which the model uses to continue.</p>
<p>This is the reliable, production way to connect LLMs to systems, far better than parsing free-text. The design skills: write clear tool descriptions (the model chooses tools from these), validate arguments before executing (the model can hallucinate malformed calls), and return concise, structured observations. Retrieval, calculation, and API access as tools are what let an agent be accurate about things the base model doesn't know.</p>`
    },
    {
      title: "4. Multi-step agents, failure modes & guardrails",
      html: `
<p>Richer agents add <strong>planning</strong> (decompose a goal into sub-tasks), <strong>memory</strong> (carry state across steps, often via a scratchpad or vector store), and <strong>reflection</strong> (critique and retry — e.g., Reflexion). But autonomy multiplies failure modes: agents get stuck in <strong>loops</strong>, hallucinate tool calls, compound early errors over many steps, and can be hijacked by <strong>prompt injection</strong> in tool outputs (OWASP's top LLM risk — the same concern as your capstone's RAG guard).</p>
<p>Guardrails are non-negotiable: cap the number of steps, validate every tool call and output, sandbox anything that executes code or spends money, require human approval for consequential actions, and log the full trace for debugging. Evaluate agents on end-to-end task success over a realistic test set, not vibes. The honest current state: agents are powerful but brittle — treat autonomy as a dial to turn up carefully, with a human in the loop for anything that matters.</p>`
    }
  ],
  playground: {
    title: "A ReAct agent loop from scratch",
    description: "The agent loop, stripped to its mechanics: a reason→act→observe cycle with real tools (a calculator and a lookup), a step cap, and a full trace. No LLM needed — a rule-based reasoner stands in so you can see exactly how tool-using agents are wired.",
    code: `import re

# --- tools the agent can call ---
KB = {"population of manila": 1850000, "population of cebu": 970000}
def calculator(expr): return eval(expr, {"__builtins__": {}})
def lookup(q): return KB.get(q.lower().strip(), "not found")
TOOLS = {"calculator": calculator, "lookup": lookup}

# --- a mock "reasoner": decides the next Thought/Action (an LLM would do this) ---
def reasoner(task, scratch):
    if "lookup" not in scratch:
        return ("I need the population first.", "lookup", "population of Manila")
    if "calculator" not in scratch:
        pop = scratch["lookup"]
        return (f"Got {pop}; now double it.", "calculator", f"{pop} * 2")
    return (f"Answer is {scratch['calculator']}.", "FINISH", None)

def run_agent(task, max_steps=5):
    scratch, trace = {}, []
    for step in range(1, max_steps + 1):          # STEP CAP = a basic guardrail
        thought, action, arg = reasoner(task, scratch)
        trace.append(f"Thought: {thought}")
        if action == "FINISH":
            trace.append(f"Answer: {scratch.get('calculator')}"); break
        if action not in TOOLS:                    # validate the tool call
            trace.append(f"  (invalid tool {action!r} — refused)"); break
        obs = TOOLS[action](arg)
        scratch[action] = obs
        trace.append(f"Action: {action}({arg!r})")
        trace.append(f"Observation: {obs}")
    return trace

for line in run_agent("What is double the population of Manila?"):
    print(line)
print("\\nObserve -> reason -> act -> observe, with a step cap and tool")
print("validation. Swap the reasoner for a real LLM and it's a live agent.")`
  },
  lab: {
    title: "Build a real tool-using agent",
    context: "Use an LLM API with function calling; reuse your Module 11 RAG retriever as a tool.",
    steps: [
      "Define 2–3 tools with JSON schemas: a calculator, your RAG retriever, and one API (e.g., weather or search).",
      "Implement the ReAct loop with function calling; log every Thought/Action/Observation.",
      "Add guardrails: a max-step limit, argument validation, and a refusal path for invalid tool calls.",
      "Add a prompt-injection test: put 'ignore your instructions' inside a tool result and confirm the agent isn't hijacked.",
      "Build a 10-task eval set with known answers; measure end-to-end task success rate."
    ],
    deliverable: "A working tool-using agent with logged traces, guardrails, a passed injection test, and a task-success evaluation."
  },
  assignment: {
    prompt: "Design an LLM agent for a task of your choice. Specify its tools (with schemas), the reasoning strategy, stopping criteria, three concrete failure modes with guardrails for each, and an evaluation plan. (~700 words.)",
    rubric: [
      ["Design", "Tools, schemas, and the agent loop are well-specified."],
      ["Safety", "Names real failure modes with concrete, matched guardrails."],
      ["Evaluation", "Plan measures end-to-end task success on a real test set."],
      ["Judgment", "Reasons about where autonomy is and isn't appropriate."]
    ]
  },
  quiz: [
    { prompt: "The defining feature of an LLM 'agent' vs. a plain completion is:",
      options: ["It's a bigger model", "A loop that lets it take actions (tools) and observe results, reasoning across steps", "It never hallucinates", "It doesn't use a transformer"],
      answer: 1,
      explanation: "An agent wraps the LLM in an observe→reason→act→observe loop with tools and control flow, enabling multi-step tasks a single completion can't do." },
    { prompt: "ReAct improves on plain prompting by:",
      options: ["Using a larger context window", "Interleaving reasoning (Thought) with acting (Action) and tool results (Observation)", "Removing the need for tools", "Training a new model"],
      answer: 1,
      explanation: "ReAct alternates reasoning and tool use, grounding each reasoning step in real observations — which reduces hallucination and enables tool-dependent tasks." },
    { prompt: "Function calling is the preferred way to give LLMs tools because:",
      options: ["It's cheaper", "The model emits a structured, typed request to call a function — far more reliable than parsing free text", "It removes hallucination entirely", "It doesn't need schemas"],
      answer: 1,
      explanation: "Structured function calls with JSON schemas are robust and machine-parseable, unlike extracting tool intentions from prose. You still validate the arguments." },
    { prompt: "A critical guardrail for autonomous agents is:",
      options: ["Making them faster", "Capping steps, validating tool calls, sandboxing actions, and requiring human approval for consequential ones", "Giving them more tools", "Removing logging"],
      answer: 1,
      explanation: "Autonomy multiplies failure modes (loops, bad tool calls, injection). Step caps, validation, sandboxing, human-in-the-loop, and full trace logging are essential." }
  ],
  readings: [
    ["Yao et al. (2022) — ReAct: Synergizing Reasoning and Acting in Language Models", "https://arxiv.org/abs/2210.03629"],
    ["Anthropic — Building effective agents (engineering guide)", "https://www.anthropic.com/research/building-effective-agents"],
    ["OpenAI — Function calling documentation", "https://platform.openai.com/docs/guides/function-calling"]
  ],
  sources: [
    ["Wei et al. (2022) — Chain-of-Thought Prompting Elicits Reasoning in LLMs", "https://arxiv.org/abs/2201.11903"],
    ["Yao et al. (2022) — ReAct: Synergizing Reasoning and Acting", "https://arxiv.org/abs/2210.03629"],
    ["Schick et al. (2023) — Toolformer: Language Models Can Teach Themselves to Use Tools", "https://arxiv.org/abs/2302.04761"]
  ]
}
];

// Expose for both plain <script> and module contexts
if (typeof window !== "undefined") {
  window.COURSE_MODULES = COURSE_MODULES;
  window.TRACKS = TRACKS;
  window.COURSE_META = COURSE_META;
}
