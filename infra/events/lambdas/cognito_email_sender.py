import base64
import logging
import os
import smtplib
from email.mime.text import MIMEText

from aws_encryption_sdk import CommitmentPolicy, EncryptionSDKClient
from aws_encryption_sdk.key_providers.kms import StrictAwsKmsMasterKeyProvider

logger = logging.getLogger()
logger.setLevel(logging.INFO)

_sdk_client = EncryptionSDKClient(
    commitment_policy=CommitmentPolicy.REQUIRE_ENCRYPT_ALLOW_DECRYPT
)


def _get_subject_body(trigger_source: str, code: str) -> tuple[str, str]:
    if "_SignUp" in trigger_source or "_ResendCode" in trigger_source:
        return "Verify your email", f"Your verification code is: {code}"
    elif "_ForgotPassword" in trigger_source:
        return "Reset your password", f"Your password reset code is: {code}"
    elif "_AdminCreateUser" in trigger_source:
        return "Your temporary password", f"Your temporary password is: {code}"
    else:
        return "Your confirmation code", f"Your code is: {code}"


def handler(event: dict, context) -> None:
    trigger_source = event["triggerSource"]
    code_encrypted = event["request"]["code"]
    email = event["request"]["userAttributes"]["email"]
    provider = os.environ.get("EMAIL_PROVIDER", "mailpit")

    try:
        key_provider = StrictAwsKmsMasterKeyProvider(
            key_ids=[os.environ["KMS_KEY_ARN"]]
        )
        plaintext, _ = _sdk_client.decrypt(
            source=base64.b64decode(code_encrypted),
            key_provider=key_provider,
        )
        code = plaintext.decode("utf-8")

        subject, body = _get_subject_body(trigger_source, code)

        logger.info(
            "Sending email via %s to %s (trigger: %s)", provider, email, trigger_source
        )

        if provider == "sendgrid":
            api_key = os.environ.get("SENDGRID_API_KEY", "")
            if not api_key:
                raise RuntimeError(
                    "SendGrid provider selected but SENDGRID_API_KEY is not configured"
                )
        else:
            msg = MIMEText(body)
            msg["Subject"] = subject
            msg["From"] = os.environ["EMAIL_FROM"]
            msg["To"] = email
            with smtplib.SMTP(
                os.environ["SMTP_HOST"], int(os.environ["SMTP_PORT"])
            ) as s:
                s.sendmail(msg["From"], [email], msg.as_string())

    except Exception:
        logger.error("Failed to send email", exc_info=True)
        raise
