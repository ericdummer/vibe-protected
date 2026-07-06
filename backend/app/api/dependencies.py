from fastapi import Depends, HTTPException

from app.core.security import get_current_user
from app.models.user import User


async def get_current_tenant_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Resolve the authenticated user and require tenant assignment.

    Use in place of `get_current_user` on any route scoped to `current_user.tenant_id`.
    """
    if current_user.tenant_id is None:
        raise HTTPException(status_code=403, detail="User is not assigned to a tenant")
    return current_user
