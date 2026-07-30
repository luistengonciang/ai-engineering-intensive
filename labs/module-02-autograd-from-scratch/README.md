# Module 2 — Neural Net From Scratch (NumPy → PyTorch)

[`lab2_numpy_to_pytorch_autograd.ipynb`](lab2_numpy_to_pytorch_autograd.ipynb) —
a synthetic 3-class spiral dataset and a 3-layer network (2→8→8→3, ReLU
hidden layers, softmax output), taken all the way from hand-derived backprop
to a verified PyTorch reimplementation:

1. **Forward + backward pass in pure NumPy** — cross-entropy loss and its
   gradient derived and coded by hand, trained with mini-batch gradient
   descent on a proper 60/20/20 train/val/test split.
2. **Finite-difference gradient check** — the analytic gradient on `W1` is
   compared against a central-difference numeric gradient; max relative error
   ≈ 5.8e-9, mean ≈ 4.5e-10, both far inside the 1e-6 threshold the lab asks for.
3. **The same network reimplemented in PyTorch** (`nn.Module`), initialized
   from the *identical* NumPy weights and trained on the *identical* split at
   `lr=0.1`, so its loss curve is a direct, apples-to-apples check against the
   hand-written version (both land at ~99.3% val accuracy).
4. **Ablation: remove the nonlinearity.** Swapping ReLU for the identity
   collapses the 3-layer network to a single affine map (three matrix
   multiplies compose into one) — test accuracy drops from 1.00 to 0.5433,
   barely above the 0.333 chance level for 3 balanced classes.
5. **A learning-rate sweep** (0.001 / 0.1 / 2.0) from an identical starting
   point and split, with written analysis of underfitting-by-undertraining,
   the well-converged case, and divergence/dead-ReLU behavior at `lr=2.0`.

Run with Jupyter: `jupyter notebook lab2_numpy_to_pytorch_autograd.ipynb`
(needs `numpy`, `matplotlib`, `torch`).
