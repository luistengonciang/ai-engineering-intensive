# Second Capstone — Document Q&A (RAG)

A complete, runnable **Retrieval-Augmented Generation** service — the Module 11 counterpart to the forecasting capstone. Ask questions; it retrieves relevant passages from a knowledge base and answers grounded in them, with citations.

```
projects/02-rag-qa-capstone/
├── backend/
│   ├── knowledge/           the corpus (markdown; drop in your own docs)
│   ├── rag_qa.py            chunk -> embed (TF-IDF) -> retrieve -> ground -> answer
│   ├── app.py               FastAPI: /health, /sources, /ask
│   ├── test_app.py          pytest suite
│   └── requirements.txt
└── frontend/
    └── index.html           single-file UI (no build step)
```

## Run it

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload          # http://127.0.0.1:8000  (docs at /docs)
```

Then open `frontend/index.html` in a browser (it calls the API at `127.0.0.1:8000`; the base URL is editable in the UI). Ask a question or click an example.

Run the tests:
```bash
cd backend && pip install pytest && pytest -v
```

## How it works (Module 11)

1. **Load & chunk** — every markdown file in `knowledge/` is split into paragraph chunks, each tagged with its source and heading.
2. **Embed & index** — chunks are vectorized with TF-IDF (a real, if basic, embedding).
3. **Retrieve** — the question is vectorized and the top-k chunks are found by cosine similarity.
4. **Ground & answer** — retrieved chunks are the *only* material used to answer. Answering is pluggable: set `OPENAI_API_KEY` (and `pip install openai`) for a real LLM; otherwise a deterministic extractive answer stitches the retrieved passages. Either way it cites sources.

## Design notes

- **Grounded, not generated from memory.** The model answers from retrieved passages, so it cites sources and won't invent facts not in the corpus. Ask something outside the knowledge base and it says it doesn't know.
- **Prompt-injection guard.** The user's question is treated as data; injection attempts (`"ignore previous instructions…"`) are detected and flagged (OWASP LLM Top 10).
- **Swap the retriever.** TF-IDF + cosine is the simplest real retriever. Replace it with a neural sentence embedder + a vector DB (FAISS, pgvector, Chroma) behind the same `retrieve()` interface — nothing else changes.
- **Bring your own docs.** Drop markdown files into `knowledge/` and restart; they're indexed automatically.

## Make it yours

- Add an evaluation set (question → expected source) and measure **retrieval hit-rate** and **answer faithfulness** (RAGAS-style).
- Add re-ranking of retrieved chunks, and streaming of the LLM answer.
- Reuse the Next.js frontend pattern from the forecasting capstone for a richer UI.
