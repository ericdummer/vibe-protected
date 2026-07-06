from pydantic import BaseModel


class ChatTokenResponse(BaseModel):
    token: str
    expires_in: int = 300
