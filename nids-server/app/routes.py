from __future__ import annotations
from flask import Blueprint, request
from werkzeug.exceptions import BadRequest
from .model import predict_one, get_predictor
from .simulator import simulate_features, AttackType

api_bp = Blueprint("api", __name__)

@api_bp.get("/health")
def health():
    try:
        get_predictor()
        model_loaded = True
    except Exception:
        model_loaded = False
    return {"status": "ok", "model_loaded": model_loaded}


@api_bp.post("/predict")
def predict():
    if not request.is_json:
        raise BadRequest("Expected application/json")
    payload = request.get_json(silent=True) or {}
    if not isinstance(payload, dict):
        raise BadRequest("Body must be a JSON object of raw NSL-KDD features")
    try:
        result = predict_one(payload)
        return {"ok": True, **result}
    except Exception as e:
        raise BadRequest(str(e))


@api_bp.post("/simulate")
def simulate():
    if not request.is_json:
        raise BadRequest("Expected application/json")
    body = request.get_json(silent=True) or {}
    kind = (body.get("type") or "normal").lower()
    if kind not in ("normal","dos","probe","r2l","u2r"):
        raise BadRequest("type must be one of: normal, dos, probe, r2l, u2r")

    intensity = body.get("intensity", 1.0)
    try:
        intensity = float(intensity)
    except Exception:
        intensity = 1.0

    features = simulate_features(kind, intensity)  # type: ignore[arg-type]
    result = predict_one(features)
    return {"ok": True, "type": kind, "intensity": intensity, "features": features, **result}
