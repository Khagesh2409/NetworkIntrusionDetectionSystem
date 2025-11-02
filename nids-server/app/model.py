from __future__ import annotations
import json
import math
import os
import threading
from typing import Optional, Tuple

import pandas as pd
from joblib import load
from flask import current_app

_model_lock = threading.Lock()
_predictor = None  # type: Optional[object]


def _sigmoid(x: float) -> float:
    try:
        return 1.0 / (1.0 + math.exp(-float(x)))
    except OverflowError:
        return 0.0 if x < 0 else 1.0


class SklearnPredictor:
    def __init__(self, pipeline_obj) -> None:
        self.pipe = pipeline_obj

    def predict(self, df: pd.DataFrame) -> Tuple[int, float]:
        pred = int(self.pipe.predict(df)[0])
        proba = None
        if hasattr(self.pipe, "predict_proba"):
            try:
                proba = float(self.pipe.predict_proba(df)[0, 1])
            except Exception:
                proba = None
        if proba is None and hasattr(self.pipe, "decision_function"):
            try:
                score = float(self.pipe.decision_function(df)[0])
                proba = _sigmoid(score)
            except Exception:
                proba = 1.0 if pred == 1 else 0.0
        if proba is None:
            proba = 1.0 if pred == 1 else 0.0
        return pred, proba


class AnnPredictor:
    def __init__(self, preprocessor_path: str, model_path: str) -> None:
        # Lazy import tensorflow to avoid hard dependency when not needed
        import tensorflow as tf  # type: ignore
        self.tf = tf
        self.pre = load(preprocessor_path)
        self.model = tf.keras.models.load_model(model_path)

    def predict(self, df: pd.DataFrame) -> Tuple[int, float]:
        X = self.pre.transform(df)
        proba = float(self.model.predict(X, verbose=0).ravel()[0])
        pred = int(proba >= 0.5)
        return pred, proba


def _build_predictor_from_meta(meta_path: str) -> Optional[object]:
    if not os.path.isfile(meta_path):
        return None
    try:
        with open(meta_path, "r") as f:
            meta = json.load(f)
    except Exception:
        return None

    best_name = (meta or {}).get("best_model_name")
    files = (meta or {}).get("artifact_files") or []
    # Prefer ANN if explicitly recorded
    if best_name == "ANN" or any(os.path.basename(p) == "best_ann.h5" for p in files):
        # Locate artifact paths relative to meta file
        base_dir = os.path.dirname(meta_path)
        pre = next((os.path.join(base_dir, p) for p in files if p.endswith("preprocessor.joblib")), None)
        h5 = next((os.path.join(base_dir, p) for p in files if p.endswith("best_ann.h5")), None)
        if pre and h5 and os.path.isfile(pre) and os.path.isfile(h5):
            return AnnPredictor(pre, h5)
        # Fall through if not found

    # Otherwise try sklearn pipeline
    base_dir = os.path.dirname(meta_path)
    joblib_path = next((os.path.join(base_dir, p) for p in files if p.endswith(".joblib")), None)
    if joblib_path and os.path.isfile(joblib_path):
        return SklearnPredictor(load(joblib_path))
    return None


def get_predictor():
    global _predictor
    if _predictor is None:
        with _model_lock:
            if _predictor is None:
                # Try meta-driven loading first
                meta_path = current_app.config.get("META_PATH")
                pred = _build_predictor_from_meta(meta_path) if meta_path else None
                if pred is None:
                    # Fallback: load sklearn pipeline directly from MODEL_PATH
                    model_path = current_app.config.get("MODEL_PATH")
                    pred = SklearnPredictor(load(model_path))
                _predictor = pred
    return _predictor


def predict_one(features: dict) -> dict:
    """Run prediction on a single feature dict (raw NSL-KDD features).
    Returns: { label: 0|1, prob_attack: float }
    """
    predictor = get_predictor()
    df = pd.DataFrame([features])
    label, proba = predictor.predict(df)
    return {"label": int(label), "prob_attack": float(proba)}
