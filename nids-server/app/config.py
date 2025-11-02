import os
from dataclasses import dataclass
from dotenv import load_dotenv

@dataclass
class AppConfig:
    def __init__(self) -> None:
        # Load .env from project root of nids-server
        load_dotenv(override=False)
        self.FLASK_ENV = os.getenv("FLASK_ENV", "development")
        # If META_PATH exists, server will auto-detect whether best model is sklearn or ANN.
        # Otherwise, MODEL_PATH will be used directly (expects a sklearn Pipeline .joblib).
        self.META_PATH = os.getenv("META_PATH", "../nids-model/artifacts/meta.json")
        self.MODEL_PATH = os.getenv("MODEL_PATH", "../nids-model/artifacts/best_model.joblib")
        self.HOST = os.getenv("HOST", "127.0.0.1")
        self.PORT = int(os.getenv("PORT", "5000"))
