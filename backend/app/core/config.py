import os
from typing import Any
from functools import lru_cache
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env",),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Vibe API"
    app_version: str = "dev"
    deploy_time: str = "unknown"
    environment: str = "local"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000
    database_url: str | None = None
    db_host: str | None = None
    db_port: int = 5432
    db_name: str | None = None
    db_user: str | None = None
    aws_region: str = "us-west-2"
    db_iam_auth: bool = False
    redshift_iam_auth: bool = False
    redshift_host: str | None = None
    # ECS injects REDSHIFT_PORT="" when Redshift is not deployed; treat "" as absent.
    redshift_port: int | None = None
    redshift_db_name: str | None = None

    @field_validator("redshift_port", mode="before")
    @classmethod
    def coerce_empty_redshift_port(cls, v: Any) -> Any:
        """Convert an empty string to None so Pydantic doesn't fail on int parsing."""
        if v == "" or v is None:
            return None
        return v

    redshift_db_user: str | None = None
    redshift_workgroup_name: str | None = None
    redshift_reporting_schema: str = "reporting"
    redshift_smoke_test_view: str = "redshift_smoke_test"
    cognito_user_pool_id: str | None = None
    cognito_client_id: str | None = None
    event_bus_name: str = "default"
    emit_events_enabled: bool = True
    chat_token_signing_key_secret_arn: str | None = None
    local_dev_auth: bool = False
    auth_secret: str | None = None
    nextauth_test_bypass: bool = False
    nextauth_bypass_secret: str | None = None

    @property
    def cognito_jwks_url(self) -> str | None:
        if not self.cognito_user_pool_id:
            return None
        return (
            f"https://cognito-idp.{self.aws_region}.amazonaws.com"
            f"/{self.cognito_user_pool_id}/.well-known/jwks.json"
        )

    @model_validator(mode="after")
    def check_database_config(self) -> "Settings":
        iam_auth_ok = (
            self.db_iam_auth and self.db_host and self.db_name and self.db_user
        )
        if self.database_url is None and not iam_auth_ok:
            raise ValueError(
                "database_url, or db_iam_auth with db_host/db_name/db_user must be set"
            )
        return self

    @model_validator(mode="after")
    def check_bypass_config(self) -> "Settings":
        if self.nextauth_test_bypass and not self.nextauth_bypass_secret:
            raise ValueError(
                "NEXTAUTH_BYPASS_SECRET must be set when NEXTAUTH_TEST_BYPASS=true"
            )
        return self

    @property
    def redshift_configured(self) -> bool:
        return bool(
            self.redshift_iam_auth
            and self.redshift_host
            and self.redshift_db_name
            and self.redshift_workgroup_name
        )

    def __init__(self, **values: Any) -> None:
        if os.getenv("PYTHON_DOTENV_DISABLED") == "1" and "_env_file" not in values:
            values["_env_file"] = None
        super().__init__(**values)


@lru_cache
def get_settings() -> Settings:
    return Settings()
