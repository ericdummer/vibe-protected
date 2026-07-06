"""
Generic mock items router — demonstrates the ID-routing pattern.

ID-routing: the first 3 digits of the item_id control the response status.

  item_id starts with 404 → 404 Not Found
  item_id starts with 500 → 500 Internal Server Error
  anything else           → 200 OK with a fake item payload

Examples:
  GET /api/items/abc-123          → 200 {"id": "abc-123", "name": "Widget"}
  GET /api/items/404-nonexistent  → 404 {"detail": "Item not found"}
  GET /api/items/500-bad          → 500 {"detail": "Internal server error"}
"""

import re

from fastapi import APIRouter, HTTPException

router = APIRouter()

_ID_STATUS_RE = re.compile(r"^(\d{3})")


def _status_from_id(item_id: str) -> int | None:
    m = _ID_STATUS_RE.match(item_id)
    if m:
        code = int(m.group(1))
        if code in (400, 401, 403, 404, 409, 422, 500, 503):
            return code
    return None


@router.get("/api/items/{item_id}")
def get_item(item_id: str) -> dict:
    status = _status_from_id(item_id)
    if status:
        raise HTTPException(status_code=status, detail=_detail(status))
    return {"id": item_id, "name": "Mock Item", "status": "active"}


@router.get("/api/items")
def list_items() -> list:
    return [
        {"id": "abc-001", "name": "First Mock Item", "status": "active"},
        {"id": "abc-002", "name": "Second Mock Item", "status": "active"},
    ]


def _detail(status: int) -> str:
    messages = {
        400: "Bad request",
        401: "Unauthorized",
        403: "Forbidden",
        404: "Item not found",
        409: "Conflict",
        422: "Unprocessable entity",
        500: "Internal server error",
        503: "Service unavailable",
    }
    return messages.get(status, "Error")
