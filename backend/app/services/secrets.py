import json
import logging

import boto3

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def get_chat_signing_key() -> str:
    settings = get_settings()
    client = boto3.client("secretsmanager")
    try:
        response = client.get_secret_value(
            SecretId=settings.chat_token_signing_key_secret_arn
        )
        return json.loads(response["SecretString"])["value"]
    except Exception as e:
        logger.error("Failed to retrieve chat signing key: %s", e)
        raise
