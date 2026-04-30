import socket
import sys

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

router = APIRouter()


@router.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Application is running"}


@router.get("/")
async def root():
    return {"message": "Welcome"}


@router.get("/info")
async def info(settings: Settings = Depends(get_settings)):
    return {
        "app": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "python": sys.version.split()[0],
        "hostname": socket.gethostname(),
    }
