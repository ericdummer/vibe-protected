# Connecting to RDS and Redshift via AWS Console

## Prerequisites

Your IAM identity needs the following policies:
- **RDS Query Editor**: no extra policy needed — the Data API uses the breakglass secret directly
- **Redshift Query Editor v2**: attach `AmazonRedshiftQueryEditorV2NoSharing`

```bash
# IAM user
aws iam attach-user-policy \
  --user-name YOUR_USERNAME \
  --policy-arn arn:aws:iam::aws:policy/AmazonRedshiftQueryEditorV2NoSharing

# Or IAM role
aws iam attach-role-policy \
  --role-name YOUR_ROLE_NAME \
  --policy-arn arn:aws:iam::aws:policy/AmazonRedshiftQueryEditorV2NoSharing
```

---

## RDS (Aurora PostgreSQL)

The Aurora cluster has the Data API enabled. The Query Editor connects through AWS's backend — no VPN or bastion required.

### Look up the breakglass secret ARN

```bash
pulumi -C infra stack output --stack <stack> breakglassDatabaseSecretArn
```

### Connect

1. AWS Console → **RDS** → **Query Editor**
2. Select the cluster: `startup-<env>-postgres`
3. Authentication: **Connect with a Secrets Manager ARN**
4. Secret ARN: paste the value from above
5. Database name: `demodb`
6. Click **Connect**

### Useful queries

```sql
-- Active users (matches the /api/v1/demo-user endpoint)
SELECT * FROM users WHERE deleted_at IS NULL;

-- All tables
SELECT tablename FROM pg_tables WHERE schemaname = 'public';
```

---

## Redshift Serverless

### First-time account setup (once per AWS account)

The first time you open Query Editor v2 in a new AWS account you will see a **Configure account** screen with an error toast saying "User information couldn't be retrieved." This is expected — it means no account has been configured yet. Click **Configure account** to complete the one-time setup.

> This is a per-AWS-account step, not per-user. Once done, all users with the policy can use Query Editor v2.

### Look up the admin secret ARN

```bash
pulumi -C infra stack output --stack <stack> redshiftAdminPasswordSecretArn
```

### Connect

1. AWS Console → **Amazon Redshift** → **Query editor v2**
2. In the left panel, click **+** next to Serverless workgroups
3. Workgroup: `startup-<env>-analytics`
4. Authentication: **Secrets Manager ARN**
5. Secret ARN: paste the value from above
6. Click **Connect**

### Databases

| Database | Contents |
|---|---|
| `analytics` | Reporting schema, smoke test view |
| `demodb` | Zero-ETL replica of Aurora — mirrors RDS tables in real time |

### Useful queries

```sql
-- Smoke test (confirms Redshift connectivity and IAM user)
SELECT * FROM reporting.redshift_smoke_test;

-- Users replicated from RDS (matches /api/v1/demo-user)
SELECT * FROM demodb.public.users WHERE deleted_at IS NULL;

-- Check replication lag
SELECT * FROM SVV_INTEGRATION_TABLE_STATE;
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| RDS Query Editor: "Data API not enabled" | `enableHttpEndpoint` not set | Run `pulumi up` — it's already enabled in the stack |
| RDS Query Editor: "missing username or password" | Used the app secret instead of breakglass | Use `breakglassDatabaseSecretArn` output |
| Redshift: "User information couldn't be retrieved" | `AmazonRedshiftQueryEditorV2NoSharing` not attached | Attach the policy to your IAM identity |
| Redshift: `demodb` database missing | Zero-ETL integration database not provisioned | Re-invoke the provisioner Lambda (see below) |
| Redshift query hangs / ECS task restarts | Missing `redshift-serverless` VPC endpoint | Already fixed — run `pulumi up` |

### Re-invoke the Redshift provisioner

```bash
aws lambda invoke \
  --function-name startup-<env>-redshift-provisioner \
  --region us-west-2 \
  --cli-binary-format raw-in-base64-out \
  --payload "$(cat <<'EOF'
{
  "adminSecretArn": "<redshiftAdminPasswordSecretArn output>",
  "workgroupName": "startup-<env>-analytics",
  "databaseName": "analytics",
  "readerUsername": "report_reader",
  "iamDbUser": "IAMR:startup-<env>-ecs-task",
  "reportingSchema": "reporting",
  "smokeTestViewName": "redshift_smoke_test",
  "integrationArn": "<redshiftIntegrationArn output>",
  "rdsDbName": "demodb"
}
EOF
)" /tmp/out.json && cat /tmp/out.json
```
