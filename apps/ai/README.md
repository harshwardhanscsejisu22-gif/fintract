# ForesightX – AI Microservice

FastAPI microservice that powers ForesightX's prediction intelligence:

- `POST /summarize-market` — market summary + keywords + confidence
- `POST /sentiment` — positive / neutral / negative classification
- `POST /keywords` — TF-bigram keyword extraction
- `POST /probability` — heuristic probability hint with rationale
- `POST /speech-analysis` — speech metrics (top keywords, TTR, sentiment)
- `POST /anomaly` — z-score anomaly indices on a numeric series

The default backend is rule-based / lexicon (no model downloads, fast, deterministic).
Set `USE_SPACY=1` or `USE_TRANSFORMERS=1` and install the optional extras to enable
heavier backends.

## Run locally

```bash
cd apps/ai
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

OpenAPI docs: http://localhost:8000/docs
