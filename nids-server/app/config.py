import os
from dataclasses import dataclass
from dotenv import load_dotenv

@dataclass
class AppConfig:
    def __init__(self) -> None:
        # Load .env from project root of nids-server
        load_dotenv(override=False)
        self.FLASK_ENV = os.getenv("FLASK_ENV", "development")
        self.MODEL_PATH = os.getenv("MODEL_PATH", "../nids-model/artifacts/nids_pipeline.joblib")
        self.HOST = os.getenv("HOST", "127.0.0.1")
        self.PORT = int(os.getenv("PORT", "5000"))
