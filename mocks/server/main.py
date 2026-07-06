from fastapi import FastAPI

from apps.generic import app as generic_app

app = FastAPI(title="Mock API Server", docs_url=None, redoc_url=None)

app.mount("/generic", generic_app)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
