"""
Lightweight NLP utilities for ForesightX AI service.

The service runs without heavyweight model downloads by default. It uses
rule-based / lexicon approaches that are deterministic and fast. Optional
spaCy / transformers backends can be enabled later by setting
USE_SPACY=1 / USE_TRANSFORMERS=1 and installing the extras.
"""

from __future__ import annotations

import math
import os
import re
import string
from collections import Counter
from typing import Dict, Iterable, List, Tuple

# ---------------------------- Tokenisation ----------------------------

_TOKEN_RE = re.compile(r"[A-Za-z][A-Za-z0-9_-]+")

STOPWORDS = set(
    """
a an the and or of for to in on at by with from this that those these is are
was were be been being have has had do does did but if then so as not no it
its their them they we you he she him her his its our your my mine ours yours
who whom whose which what when where why how into over under again further than
will would could should can may might must shall let lets get gets got off
during also already any only some all each every other one two three first second
""".split()
)


def tokenize(text: str) -> List[str]:
    return [m.group(0).lower() for m in _TOKEN_RE.finditer(text)]


def words(text: str) -> List[str]:
    return [t for t in tokenize(text) if t not in STOPWORDS and len(t) > 2]


# ---------------------------- Keywords -------------------------------


def extract_keywords(text: str, top_k: int = 12) -> List[str]:
    """TF-style frequency keyword extractor with mild bigram boost."""
    toks = words(text)
    if not toks:
        return []
    unigrams = Counter(toks)
    bigrams: Counter = Counter()
    for a, b in zip(toks, toks[1:]):
        bigrams[f"{a} {b}"] += 1
    scored: Dict[str, float] = {}
    for w, c in unigrams.items():
        scored[w] = c
    for bg, c in bigrams.items():
        if c >= 2:
            scored[bg] = c * 1.4
    return [w for w, _ in sorted(scored.items(), key=lambda p: -p[1])[:top_k]]


# ---------------------------- Sentiment ------------------------------

POS = set(
    "great good strong positive boost surge gain improve improving rise higher up record bull bullish optimistic confidence breakthrough win wins reform agreement deal grow growth growing breakthrough surplus rally robust resilient innovate innovation".split()
)
NEG = set(
    "bad weak negative slump fall fallen drop decline decrease lower bear bearish pessimistic loss losing crisis collapse risk risky concern concerns fear panic crash inflation deficit shrink shrinking shutdown delay stalled".split()
)


def analyze_sentiment(text: str) -> Tuple[str, float]:
    toks = words(text)
    if not toks:
        return ("neutral", 0.5)
    pos = sum(1 for t in toks if t in POS)
    neg = sum(1 for t in toks if t in NEG)
    if pos == 0 and neg == 0:
        return ("neutral", 0.5)
    score = pos / max(1, pos + neg)
    if score > 0.6:
        return ("positive", score)
    if score < 0.4:
        return ("negative", 1 - score)
    return ("neutral", 0.5 + (score - 0.5) * 0.2)


# ---------------------------- Probability ----------------------------

# Heuristic priors keyed by intent-style cue words.
HEDGE_DOWN = ("rare", "unlikely", "doubt", "doubtful", "improbable", "low chance")
HEDGE_UP = ("almost certain", "expected", "likely", "guaranteed", "imminent", "confirmed")


def estimate_probability(title: str, description: str) -> Tuple[float, str]:
    text = f"{title}. {description}".lower()
    base = 0.5
    rationale: List[str] = []
    for cue in HEDGE_UP:
        if cue in text:
            base += 0.12
            rationale.append(f"upward cue: '{cue}'")
    for cue in HEDGE_DOWN:
        if cue in text:
            base -= 0.12
            rationale.append(f"downward cue: '{cue}'")
    if any(k in text for k in ("ipl", "cricket", "bollywood")):
        base += 0.05
        rationale.append("entertainment market — slightly bullish base rate")
    if any(k in text for k in ("rate cut", "repo cut", "rbi cut")):
        base -= 0.10
        rationale.append("policy moves are conservative — slight bearish prior")
    base = max(0.05, min(0.95, base))
    if not rationale:
        rationale.append("uniform prior — insufficient cues in text")
    return (base, "; ".join(rationale))


# ---------------------------- Summary --------------------------------


def summarize(title: str, description: str, max_chars: int = 280) -> str:
    s = description.strip()
    if len(s) > max_chars:
        cutoff = s[:max_chars].rsplit(" ", 1)[0]
        s = cutoff + "…"
    return f"Forecast intelligence summary — {title.strip()} :: {s}"


# ---------------------------- Speech analysis ------------------------


def speech_analysis(text: str) -> Dict[str, object]:
    toks = words(text)
    counts = Counter(toks).most_common(20)
    sentiment_label, sentiment_score = analyze_sentiment(text)
    return {
        "wordCount": len(toks),
        "uniqueCount": len(set(toks)),
        "topKeywords": [{"keyword": k, "count": c} for k, c in counts],
        "sentiment": {"label": sentiment_label, "score": sentiment_score},
        "ttr": (len(set(toks)) / len(toks)) if toks else 0.0,  # type-token ratio
    }


# ---------------------------- Anomaly --------------------------------


def detect_anomalies(values: Iterable[float], z: float = 2.5) -> List[int]:
    arr = list(values)
    if len(arr) < 5:
        return []
    mean = sum(arr) / len(arr)
    var = sum((x - mean) ** 2 for x in arr) / len(arr)
    sd = math.sqrt(var) or 1e-9
    out = []
    for i, v in enumerate(arr):
        if abs((v - mean) / sd) >= z:
            out.append(i)
    return out


# ---------------------------- Optional backends ----------------------

USE_SPACY = os.getenv("USE_SPACY") in ("1", "true", "yes")
USE_TRANSFORMERS = os.getenv("USE_TRANSFORMERS") in ("1", "true", "yes")
