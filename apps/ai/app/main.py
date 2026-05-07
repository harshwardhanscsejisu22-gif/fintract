"""ForesightX AI microservice — FastAPI entrypoint."""

from __future__ import annotations

import os
from typing import List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .nlp import (
    analyze_sentiment,
    detect_anomalies,
    estimate_probability,
    extract_keywords,
    speech_analysis,
    summarize,
)

app = FastAPI(
    title="ForesightX AI",
    description="Forecasting intelligence microservice — keywords, sentiment, summaries, probability hints.",
    version="0.1.0",
)

origins = [
    o.strip()
    for o in os.getenv("AI_ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:4000").split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root() -> dict:
    return {"service": "foresightx-ai", "ok": True}


@app.get("/health")
def health() -> dict:
    return {"ok": True}


# ---------------------------- Schemas ---------------------------------


class TextInput(BaseModel):
    text: str = Field(..., min_length=1, max_length=20000)


class MarketInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    description: str = Field(..., min_length=1, max_length=8000)


class SummaryOut(BaseModel):
    summary: str
    confidence: float
    keywords: List[str]


class SentimentOut(BaseModel):
    label: str
    score: float


class KeywordsOut(BaseModel):
    keywords: List[str]


class ProbabilityOut(BaseModel):
    probability: float
    rationale: str


class SpeechOut(BaseModel):
    wordCount: int
    uniqueCount: int
    topKeywords: List[dict]
    sentiment: SentimentOut
    ttr: float


class AnomalyInput(BaseModel):
    values: List[float] = Field(..., min_length=1, max_length=10000)
    z: Optional[float] = 2.5


class AnomalyOut(BaseModel):
    indices: List[int]


# ---------------------------- Endpoints -------------------------------


@app.post("/summarize-market", response_model=SummaryOut)
def summarize_market(payload: MarketInput) -> SummaryOut:
    text = f"{payload.title}\n{payload.description}"
    keywords = extract_keywords(text, top_k=10)
    summary = summarize(payload.title, payload.description)
    sentiment_label, sentiment_score = analyze_sentiment(text)
    confidence = 0.5 + (0.0 if sentiment_label == "neutral" else 0.15)
    confidence = round(max(0.4, min(0.85, confidence)), 3)
    return SummaryOut(summary=summary, confidence=confidence, keywords=keywords)


@app.post("/sentiment", response_model=SentimentOut)
def sentiment(payload: TextInput) -> SentimentOut:
    label, score = analyze_sentiment(payload.text)
    return SentimentOut(label=label, score=round(score, 4))


@app.post("/keywords", response_model=KeywordsOut)
def keywords(payload: TextInput) -> KeywordsOut:
    return KeywordsOut(keywords=extract_keywords(payload.text, top_k=15))


@app.post("/probability", response_model=ProbabilityOut)
def probability(payload: MarketInput) -> ProbabilityOut:
    p, rationale = estimate_probability(payload.title, payload.description)
    return ProbabilityOut(probability=round(p, 4), rationale=rationale)


@app.post("/speech-analysis", response_model=SpeechOut)
def speech(payload: TextInput) -> SpeechOut:
    data = speech_analysis(payload.text)
    return SpeechOut(**data)


@app.post("/anomaly", response_model=AnomalyOut)
def anomaly(payload: AnomalyInput) -> AnomalyOut:
    indices = detect_anomalies(payload.values, z=payload.z or 2.5)
    return AnomalyOut(indices=indices)
