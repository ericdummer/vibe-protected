from fastapi import FastAPI

from routers.generic import items

app = FastAPI(
    title="Generic Mock API",
    description="Demonstrates the ID-routing pattern for third-party API mocking.",
    docs_url="/docs",
    redoc_url=None,
)

app.include_router(items.router)
