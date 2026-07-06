from pydantic import BaseModel


class RegisterRequest(BaseModel):
    cognito_sub: str
    email: str
    first_name: str
    last_name: str
    company_name: str
