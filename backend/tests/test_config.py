"""
Test configuration management.
"""

import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings


REQUIRED_ENV_VARS = ("DATABASE_URL",)

OPTIONAL_ENV_VARS = (
    "REDSHIFT_IAM_AUTH",
    "REDSHIFT_HOST",
    "REDSHIFT_PORT",
    "REDSHIFT_DB_NAME",
    "REDSHIFT_WORKGROUP_NAME",
    "REDSHIFT_REPORTING_SCHEMA",
    "REDSHIFT_SMOKE_TEST_VIEW",
)


@pytest.fixture(autouse=True)
def _clear_settings_cache() -> None:
    """Ensure get_settings() cache does not leak between tests."""
    get_settings.cache_clear()


@pytest.fixture
def _clean_env(monkeypatch: pytest.MonkeyPatch) -> None:
    """Isolate tests from local .env and process env noise."""
    monkeypatch.setenv("PYTHON_DOTENV_DISABLED", "1")
    monkeypatch.delenv("DEBUG", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    for key in REQUIRED_ENV_VARS:
        monkeypatch.delenv(key, raising=False)

    for key in OPTIONAL_ENV_VARS:
        monkeypatch.delenv(key, raising=False)


def test_settings_loads_from_environment(
    monkeypatch: pytest.MonkeyPatch, _clean_env: None
) -> None:
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql://test_user:test_pass@localhost:5432/test_db"
    )
    monkeypatch.setenv("DEBUG", "true")

    settings = Settings()

    assert (
        settings.database_url
        == "postgresql://test_user:test_pass@localhost:5432/test_db"
    )
    assert settings.debug is True


def test_settings_requires_postgres_fields(_clean_env: None) -> None:
    with pytest.raises(ValidationError):
        Settings()


def test_get_settings_is_cached(
    monkeypatch: pytest.MonkeyPatch, _clean_env: None
) -> None:
    monkeypatch.setenv("POSTGRES_USER", "cached_user")
    monkeypatch.setenv("POSTGRES_PASSWORD", "cached_pass")
    monkeypatch.setenv("POSTGRES_DB", "cached_db")
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql://cached_user:cached_pass@localhost:5432/cached_db"
    )

    first = get_settings()
    second = get_settings()

    assert first is second


def test_settings_loads_optional_redshift_values(
    monkeypatch: pytest.MonkeyPatch, _clean_env: None
) -> None:
    monkeypatch.setenv("POSTGRES_USER", "test_user")
    monkeypatch.setenv("POSTGRES_PASSWORD", "test_pass")
    monkeypatch.setenv("POSTGRES_DB", "test_db")
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql://test_user:test_pass@localhost:5432/test_db"
    )
    monkeypatch.setenv(
        "REDSHIFT_IAM_AUTH",
        "true",
    )
    monkeypatch.setenv("REDSHIFT_HOST", "redshift.example.amazonaws.com")
    monkeypatch.setenv("REDSHIFT_PORT", "5439")
    monkeypatch.setenv("REDSHIFT_DB_NAME", "analytics")
    monkeypatch.setenv("REDSHIFT_WORKGROUP_NAME", "stage-analytics")
    monkeypatch.setenv("REDSHIFT_REPORTING_SCHEMA", "analytics_reporting")
    monkeypatch.setenv("REDSHIFT_SMOKE_TEST_VIEW", "connectivity_check")

    settings = Settings()

    assert settings.redshift_iam_auth is True
    assert settings.redshift_host == "redshift.example.amazonaws.com"
    assert settings.redshift_port == 5439
    assert settings.redshift_db_name == "analytics"
    assert settings.redshift_workgroup_name == "stage-analytics"
    assert settings.redshift_configured is True
    assert settings.redshift_reporting_schema == "analytics_reporting"
    assert settings.redshift_smoke_test_view == "connectivity_check"
