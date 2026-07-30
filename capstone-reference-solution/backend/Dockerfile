# Production image for the forecast API (Module 13 patterns:
# slim base, pinned deps in a cached layer, non-root, real ASGI server).
FROM python:3.11-slim

WORKDIR /app

# dependencies first so the layer caches across code changes
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# app code + train, then bake a model so the image is self-contained
COPY model.py train.py app.py rag.py drift.py ./
RUN python train.py

# run as non-root
RUN useradd -m appuser && chown -R appuser /app
USER appuser

EXPOSE 8000
# healthcheck hits the /health endpoint
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health').status==200 else 1)"

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
