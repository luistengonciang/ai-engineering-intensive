# AI Engineering Notes

FastAPI is the standard Python framework for serving models. It uses type hints and Pydantic models to validate requests automatically, generate interactive documentation, and serialize responses. Load the model once at startup, never per request.

Retrieval-Augmented Generation grounds a language model in external knowledge. Documents are chunked, embedded, and stored in a vector database. At query time, the most relevant chunks are retrieved by similarity and inserted into the prompt so the model answers from provided facts rather than its parametric memory. This reduces hallucination and lets answers cite sources.

Embeddings map text to dense vectors so that semantically similar text lands nearby. Cosine similarity measures closeness. Vector databases index millions of embeddings for fast approximate nearest-neighbor search.

Prompt injection is the top security risk for LLM applications: malicious instructions hidden in retrieved documents or user input can hijack the model. Treat retrieved content as data, not instructions, validate outputs, and keep humans in the loop for consequential actions.

Machine learning systems fail silently: the code runs while predictions quietly degrade as data drifts. Data drift is a change in the input distribution; concept drift is a change in the input-output relationship. Monitor input and prediction distributions and track live accuracy where labels arrive.

Deployment packages the service in a container so it runs identically everywhere. Observability rests on logs, metrics, and traces. Reproducibility requires versioning code, data, and configuration together.
