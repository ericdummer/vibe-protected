from fastapi import APIRouter

from app.api.v1 import (
    auth,
    chat,
    demo_users,
    info,
    internal,
    items,
    users,
)

api_router = APIRouter()
api_router.include_router(info.router)
api_router.include_router(demo_users.router)
api_router.include_router(auth.router)
api_router.include_router(chat.router)
api_router.include_router(items.router)
api_router.include_router(internal.router)
api_router.include_router(users.router)
