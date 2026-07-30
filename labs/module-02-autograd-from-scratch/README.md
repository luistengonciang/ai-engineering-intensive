# Module 2 — Neural Net From Scratch (NumPy)

[`lab2_numpy_to_pytorch_autograd.ipynb`](lab2_numpy_to_pytorch_autograd.ipynb) —
a synthetic 3-class spiral dataset, and a 3-layer network (2→8→8→3, ReLU
hidden layers, softmax output) with **forward pass, loss, and backward pass
written by hand in NumPy** — no autograd. Cross-entropy loss and its gradient
are derived and coded explicitly, weights are updated with plain gradient
descent, and the model is evaluated on a proper train/val/test split (60/20/20)
with loss and accuracy reported per split, per epoch.

The notebook's own framing (see its first cell) is "from NumPy gradients to
PyTorch autograd" — this file is the NumPy half of that arc: doing backprop
by hand once, so that reaching for `loss.backward()` later isn't a black box.
The PyTorch half isn't in this notebook yet (a natural next lab to add here).

Run with Jupyter: `jupyter notebook lab2_numpy_to_pytorch_autograd.ipynb`
(needs `numpy`, `matplotlib`).
