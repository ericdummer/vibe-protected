import json
import logging
import os
import smtplib
from email.mime.text import MIMEText

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def handler(event, context):
    failures = []
    for record in event["Records"]:
        try:
            detail = json.loads(record["body"])["detail"]
            send_welcome_email(detail["user"])
        except Exception:
            logger.error("Failed to send welcome email", exc_info=True)
            failures.append({"itemIdentifier": record["messageId"]})
    return {"batchItemFailures": failures}


def send_welcome_email(user: dict) -> None:
    msg = MIMEText(f"Hi {user['first_name']},\n\nYour account is ready.\n\n– The Team")
    msg["Subject"] = f"Welcome, {user['first_name']}"
    msg["From"] = os.environ["EMAIL_FROM"]
    msg["To"] = user["email"]
    with smtplib.SMTP(os.environ["SMTP_HOST"], int(os.environ["SMTP_PORT"])) as s:
        s.sendmail(msg["From"], [msg["To"]], msg.as_string())
