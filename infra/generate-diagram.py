#!/usr/bin/env python3
"""
generate-diagram.py — Render the infrastructure architecture diagram.

Output: docs/architecture.png

Prerequisites (one-time):
    brew install graphviz          # macOS — graphviz binary required by diagrams
    pip3 install diagrams          # Python package

Run from repo root:
    python3 infra/generate-diagram.py
"""

import os
import sys

try:
    from diagrams import Cluster, Diagram, Edge
    from diagrams.aws.compute import ECR, ECS
    from diagrams.aws.database import Aurora
    from diagrams.aws.management import Cloudwatch
    from diagrams.aws.network import ALB, InternetGateway
    from diagrams.aws.security import Cognito, SecretsManager
except ImportError:
    print("ERROR: 'diagrams' package not installed.")
    print("  pip3 install diagrams")
    sys.exit(1)

OUTPUT = "docs/architecture"
os.makedirs("docs", exist_ok=True)

graph_attrs = {
    "fontsize": "13",
    "bgcolor": "white",
    "pad": "1.0",
    "splines": "ortho",
    "nodesep": "0.6",
    "ranksep": "0.9",
}

node_attrs = {
    "fontsize": "11",
}

with Diagram(
    "demo-service · stage",
    filename=OUTPUT,
    show=False,
    direction="TB",
    graph_attr=graph_attrs,
    node_attr=node_attrs,
    outformat="png",
):
    internet = InternetGateway("Internet")

    with Cluster("AWS  us-west-2"):
        with Cluster("VPC  10.0.0.0/16"):
            with Cluster("Public Subnets"):
                alb = ALB("ALB\napi · app · pm-demo\n.dummer.us :443/:80")

            with Cluster("Private Subnets"):
                with Cluster("ECS Cluster  (EC2 Spot  t3.small)"):
                    backend = ECS("backend\nFastAPI\napi.dummer.us")
                    app_svc = ECS("app\nNext.js\napp.dummer.us")
                    www_svc = ECS("www\nNext.js\npm-demo.dummer.us")

                aurora = Aurora("Aurora Serverless v2\nPostgreSQL 17")

                with Cluster("VPC Interface Endpoints"):
                    secrets = SecretsManager("Secrets\nManager")
                    cognito = Cognito("Cognito\nIdP")
                    ecr = ECR("ECR\n(api + dkr)")
                    cw_logs = Cloudwatch("CloudWatch\nLogs")

    # ── Traffic flow ──────────────────────────────────────────────────────────

    internet >> alb
    alb >> [backend, app_svc, www_svc]

    # Backend is the only service that writes to the DB
    backend >> Edge(label="IAM auth") >> aurora

    # All ECS services use VPC endpoints for AWS API calls
    for svc in [backend, app_svc, www_svc]:
        svc >> Edge(label="creds") >> secrets
        svc >> cognito
        svc >> Edge(label="image pull") >> ecr
        svc >> cw_logs

print(f"✓  Diagram written to {OUTPUT}.png")
