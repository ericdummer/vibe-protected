import socket
import sys

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

router = APIRouter(prefix="/api/v1/info", tags=["info"])


@router.get("", response_model=dict)
async def get_info(settings: Settings = Depends(get_settings)):
    return {
        "app": settings.app_name,
        "version": settings.app_version,
        "deployed_at": settings.deploy_time,
        "environment": settings.environment,
        "python": sys.version.split()[0],
        "hostname": socket.gethostname(),
    }
