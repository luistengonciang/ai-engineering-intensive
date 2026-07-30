"""
app.py — FastAPI document Q&A service (second capstone).

Endpoints:
    GET  /health   liveness + index size
    GET  /sources  the documents in the knowledge base
    POST /ask      RAG-grounded answer with citations

Run:  uvicorn app:app --reload   (docs at /docs)
"""
from __future__ import annotations
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from rag_qa import RagQA

STATE: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    STATE["qa"] = RagQA()          # loads + indexes the knowledge base once
    yield
    STATE.clear()


app = FastAPI(title="Document Q&A (RAG)", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=500)
    k: int = Field(3, ge=1, le=8, description="How many chunks to retrieve.")


class Citation(BaseModel):
    source: str
    heading: str
    score: float


class AskResponse(BaseModel):
    answer: str
    citations: list[Citation]
    passages: list[str] = []
    grounded: bool
    injection_flagged: bool
    generator: str


@app.get("/health")
def health():
    qa = STATE.get("qa")
    return {"status": "ok", "chunks_indexed": qa.num_chunks if qa else 0}


@app.get("/sources")
def sources():
    qa = STATE.get("qa")
    if qa is None:
        raise HTTPException(status_code=503, detail="not ready")
    return {"sources": qa.sources(), "chunks": qa.num_chunks}


@app.post("/ask", response_model=AskResponse)
def ask(req: AskRequest):
    qa: RagQA = STATE.get("qa")
    if qa is None:
        raise HTTPException(status_code=503, detail="not ready")
    result = qa.ask(req.question, k=req.k)
    return AskResponse(**result)
