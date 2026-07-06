import sys
import os
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from circuit_breaker import handler

ARN_A = "arn:aws:lambda:us-west-2:123:function:email-notifier"
ARN_B = "arn:aws:lambda:us-west-2:123:function:slack-notifier"
ARNS = f"{ARN_A},{ARN_B}"


def _run(action: str, arns: str = ARNS):
    mock_client = MagicMock()
    with (
        patch.dict(
            os.environ, {"AWS_REGION": "us-west-2", "TARGET_FUNCTION_ARNS": arns}
        ),
        patch("boto3.client", return_value=mock_client),
    ):
        handler({"action": action}, None)
    return mock_client


def test_open_sets_concurrency_zero_for_all_targets():
    mock_client = _run("open")
    mock_client.put_function_concurrency.assert_any_call(
        FunctionName=ARN_A, ReservedConcurrentExecutions=0
    )
    mock_client.put_function_concurrency.assert_any_call(
        FunctionName=ARN_B, ReservedConcurrentExecutions=0
    )
    assert mock_client.put_function_concurrency.call_count == 2


def test_probe_sets_concurrency_one_for_all_targets():
    mock_client = _run("probe")
    mock_client.put_function_concurrency.assert_any_call(
        FunctionName=ARN_A, ReservedConcurrentExecutions=1
    )
    mock_client.put_function_concurrency.assert_any_call(
        FunctionName=ARN_B, ReservedConcurrentExecutions=1
    )
    assert mock_client.put_function_concurrency.call_count == 2


def test_default_action_is_open():
    mock_client = MagicMock()
    with (
        patch.dict(
            os.environ, {"AWS_REGION": "us-west-2", "TARGET_FUNCTION_ARNS": ARN_A}
        ),
        patch("boto3.client", return_value=mock_client),
    ):
        handler({}, None)  # no "action" key

    mock_client.put_function_concurrency.assert_called_once_with(
        FunctionName=ARN_A, ReservedConcurrentExecutions=0
    )


def test_arns_are_trimmed():
    mock_client = _run("open", arns=f"  {ARN_A}  ,  {ARN_B}  ")
    calls = mock_client.put_function_concurrency.call_args_list
    called_arns = [c.kwargs["FunctionName"] for c in calls]
    assert ARN_A in called_arns
    assert ARN_B in called_arns
