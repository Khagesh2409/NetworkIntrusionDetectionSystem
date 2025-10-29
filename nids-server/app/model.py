from __future__ import annotations
import threading
from typing import Optional
import pandas as pd
from joblib import load
from flask import current_app

_model_lock = threading.Lock()
_pipeline = None  # type: Optional[object]


def get_pipeline():
    global _pipeline
    if _pipeline is None:
        with _model_lock:
            if _pipeline is None:
                model_path = current_app.config.get("MODEL_PATH")
                _pipeline = load(model_path)
    return _pipeline


def predict_one(features: dict) -> dict:
    """Run prediction on a single feature dict (raw NSL-KDD features).
    Returns: { label: 0|1, prob_attack: float }
    """
    pipe = get_pipeline()
    df = pd.DataFrame([features])
    pred = pipe.predict(df)[0]
    proba = float(pipe.predict_proba(df)[0, 1])
    return {"label": int(pred), "prob_attack": proba}
