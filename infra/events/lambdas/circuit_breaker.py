import logging
import os

import boto3

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def handler(event, context):
    client = boto3.client("lambda", region_name=os.environ["AWS_REGION"])
    action = event.get("action", "open")
    targets = [a.strip() for a in os.environ["TARGET_FUNCTION_ARNS"].split(",")]
    for arn in targets:
        if action == "open":
            client.put_function_concurrency(
                FunctionName=arn, ReservedConcurrentExecutions=0
            )
            logger.error("Circuit OPENED for %s", arn)
        elif action == "probe":
            client.put_function_concurrency(
                FunctionName=arn, ReservedConcurrentExecutions=1
            )
            logger.info("Circuit half-opened (probe) for %s", arn)
