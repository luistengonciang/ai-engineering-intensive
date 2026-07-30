# Deep Learning Notes

Backpropagation is the reverse-mode application of the chain rule. It computes the gradient of the loss with respect to every parameter by propagating an error signal from the output layer back to the input, reusing each layer's upstream gradient. This reuse is why backpropagation costs roughly the same as a forward pass.

Nonlinear activation functions are essential between layers. Without them, a stack of affine (linear) layers collapses into a single affine transformation, so depth would add no representational power. Common activations are ReLU, GELU, sigmoid, and tanh.

The Adam optimizer combines momentum (a running average of gradients) with per-parameter adaptive scaling (a running average of squared gradients). It is the default optimizer for most deep learning. Learning-rate schedules such as warmup followed by cosine decay often matter as much as the optimizer choice.

Batch normalization normalizes layer pre-activations across a mini-batch, which smooths the loss landscape and allows higher learning rates. Layer normalization normalizes across features within a single example and is standard in transformers.

Regularization techniques fight overfitting (high variance): weight decay penalizes large weights, dropout randomly zeros activations during training, and early stopping halts training when validation loss stops improving.

The Transformer architecture replaced recurrence with self-attention, which lets every position attend to every other position in a single, parallel operation. This is why transformers train efficiently on modern hardware and handle long-range dependencies that RNNs struggle with.
