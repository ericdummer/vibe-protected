const crypto = require("crypto");
const https = require("https");
const { Client } = require("pg");
const {
    SecretsManagerClient,
    GetSecretValueCommand,
} = require("@aws-sdk/client-secrets-manager");
const {
    DescribeStatementCommand,
    ExecuteStatementCommand,
    GetStatementResultCommand,
    RedshiftDataClient,
} = require("@aws-sdk/client-redshift-data");

function assertSqlIdentifier(value, label) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(value)) {
        throw new Error(`Invalid ${label}: ${value}`);
    }
    return value;
}

function assertRedshiftDbUser(value, label) {
    if (!/^[A-Za-z_][A-Za-z0-9_:-]*$/.test(value)) {
        throw new Error(`Invalid ${label}: ${value}`);
    }
    return value;
}

function quoteIdentifier(value) {
    return `"${value.replace(/"/g, "\"\"")}"`;
}

function escapeSqlLiteral(value) {
    return value.replace(/'/g, "''");
}

function assertRequiredString(value, label) {
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error(`Missing ${label}`);
    }
    return value;
}

async function waitForStatement(client, id) {
    for (;;) {
        const description = await client.send(new DescribeStatementCommand({ Id: id }));

        if (description.Status === "FAILED" || description.Status === "ABORTED") {
            throw new Error(description.Error || `Statement ${id} failed`);
        }

        if (description.Status === "FINISHED") {
            return description;
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
}

async function runRedshiftStatement(client, input, { fetchResult = false } = {}) {
    const { Id } = await client.send(new ExecuteStatementCommand(input));
    await waitForStatement(client, Id);

    if (!fetchResult) {
        return null;
    }

    return client.send(new GetStatementResultCommand({ Id }));
}

async function createQueryEditorV2Account(region) {
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    const sessionToken = process.env.AWS_SESSION_TOKEN;

    const service = "sqlworkbench";
    const host = `sqlworkbench.${region}.amazonaws.com`;
    const path = "/accounts";
    const body = "{}";

    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, "");
    const amzDate = now.toISOString().replace(/[:-]/g, "").replace(/\.\d+Z$/, "Z");

    const headerPairs = [
        ["content-type", "application/json"],
        ["host", host],
        ["x-amz-date", amzDate],
        ...(sessionToken ? [["x-amz-security-token", sessionToken]] : []),
    ];
    const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v}`).join("\n") + "\n";
    const signedHeaders = headerPairs.map(([k]) => k).join(";");

    const payloadHash = crypto.createHash("sha256").update(body).digest("hex");
    const canonicalRequest = ["POST", path, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
        "AWS4-HMAC-SHA256",
        amzDate,
        credentialScope,
        crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
    ].join("\n");

    const signingKey = ["aws4_request", service, region, dateStamp].reduceRight(
        (key, data) => crypto.createHmac("sha256", key).update(data).digest(),
        `AWS4${secretAccessKey}`
    );
    const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");

    const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
    const reqHeaders = Object.fromEntries(headerPairs.map(([k, v]) => [k, v]));
    reqHeaders["Authorization"] = authHeader;

    return new Promise((resolve, reject) => {
        const req = https.request({ hostname: host, path, method: "POST", headers: reqHeaders }, (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
                // 200/201 = created, 409 = already exists (idempotent)
                if (res.statusCode === 200 || res.statusCode === 201 || res.statusCode === 409) {
                    resolve();
                } else {
                    reject(new Error(`sqlworkbench CreateAccount failed: ${res.statusCode} ${data}`));
                }
            });
        });
        req.on("error", reject);
        req.write(body);
        req.end();
    });
}

exports.handler = async (event) => {
    const sm = new SecretsManagerClient({});
    const { SecretString } = await sm.send(
        new GetSecretValueCommand({ SecretId: event.secretArn })
    );
    const creds = JSON.parse(SecretString);

    const client = new Client({
        host: creds.host,
        port: parseInt(creds.port),
        database: creds.dbname,
        user: creds.username,
        password: creds.password,
        ssl: { rejectUnauthorized: false },
    });

    await client.connect();

    // ── App user (DML only) ──────────────────────────────────────────────────
    await client.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${event.appDbUsername}') THEN
                CREATE USER "${event.appDbUsername}" WITH LOGIN;
            END IF;
        END
        $$;
    `);
    await client.query(`GRANT rds_iam TO "${event.appDbUsername}";`);
    await client.query(`
        GRANT USAGE ON SCHEMA public TO "${event.appDbUsername}";
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES    IN SCHEMA public TO "${event.appDbUsername}";
        GRANT USAGE, SELECT                  ON ALL SEQUENCES IN SCHEMA public TO "${event.appDbUsername}";
    `);

    // ── Migrate user (DDL) ───────────────────────────────────────────────────
    await client.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${event.migrateDbUsername}') THEN
                CREATE USER "${event.migrateDbUsername}" WITH LOGIN;
            END IF;
        END
        $$;
    `);
    await client.query(`GRANT rds_iam TO "${event.migrateDbUsername}";`);
    await client.query(`
        GRANT USAGE, CREATE ON SCHEMA public TO "${event.migrateDbUsername}";
        GRANT ALL PRIVILEGES ON ALL TABLES    IN SCHEMA public TO "${event.migrateDbUsername}";
        GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO "${event.migrateDbUsername}";
    `);

    // Default privileges: objects created BY migrate user are auto-granted to app user.
    // Aurora master user is rds_superuser (not true PG superuser), so
    // ALTER DEFAULT PRIVILEGES FOR ROLE fails. Instead, grant the migrate role to the
    // master user, SET ROLE to switch context, then reset.
    await client.query(`GRANT "${event.migrateDbUsername}" TO "${creds.username}";`);
    await client.query(`SET ROLE "${event.migrateDbUsername}";`);
    await client.query(`
        ALTER DEFAULT PRIVILEGES IN SCHEMA public
            GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES    TO "${event.appDbUsername}";
        ALTER DEFAULT PRIVILEGES IN SCHEMA public
            GRANT USAGE, SELECT                  ON SEQUENCES TO "${event.appDbUsername}";
    `);
    await client.query(`RESET ROLE;`);

    await client.end();
    return { status: "ok", appUser: event.appDbUsername, migrateUser: event.migrateDbUsername };
};

exports.redshiftHandler = async (event) => {
    const adminSecretArn = assertRequiredString(event.adminSecretArn, "adminSecretArn");
    const workgroupName = assertRequiredString(event.workgroupName, "workgroupName");
    const databaseName = assertRequiredString(event.databaseName, "databaseName");
    const readerUsername = assertRedshiftDbUser(event.readerUsername, "readerUsername");
    const iamDbUser = assertRedshiftDbUser(event.iamDbUser, "iamDbUser");
    const reportingSchema = assertSqlIdentifier(event.reportingSchema, "reportingSchema");
    const smokeTestViewName = assertSqlIdentifier(event.smokeTestViewName, "smokeTestViewName");
    const quotedReportingSchema = quoteIdentifier(reportingSchema);
    const quotedSmokeTestView = quoteIdentifier(smokeTestViewName);
    const smokeTestViewSql = `CREATE OR REPLACE VIEW ${quotedReportingSchema}.${quotedSmokeTestView} AS
SELECT
    current_database()::varchar(128) AS database_name,
    '${escapeSqlLiteral(reportingSchema)}'::varchar(128) AS schema_name,
    '${escapeSqlLiteral(smokeTestViewName)}'::varchar(128) AS view_name,
    current_user::varchar(128) AS executed_as,
    GETDATE() AS queried_at`;
    const redshiftData = new RedshiftDataClient({});

    const baseInput = {
        SecretArn: adminSecretArn,
        WorkgroupName: workgroupName,
        Database: databaseName,
    };
    const granteeUsers = [...new Set([readerUsername, iamDbUser])];

    for (const granteeUser of granteeUsers) {
        const quotedGranteeUser = quoteIdentifier(granteeUser);
        const userLookup = await runRedshiftStatement(
            redshiftData,
            {
                ...baseInput,
                Sql: `SELECT COUNT(*) FROM pg_user WHERE usename = '${escapeSqlLiteral(granteeUser)}'`,
            },
            { fetchResult: true }
        );

        const existingUsers = Number(userLookup.Records?.[0]?.[0]?.longValue ?? 0);

        if (existingUsers === 0) {
            await runRedshiftStatement(redshiftData, {
                ...baseInput,
                Sql: `CREATE USER ${quotedGranteeUser} PASSWORD DISABLE`,
            });
        } else {
            await runRedshiftStatement(redshiftData, {
                ...baseInput,
                Sql: `ALTER USER ${quotedGranteeUser} PASSWORD DISABLE`,
            });
        }
    }

    await runRedshiftStatement(redshiftData, {
        ...baseInput,
        Sql: `CREATE SCHEMA IF NOT EXISTS ${quotedReportingSchema}`,
    });

    await runRedshiftStatement(redshiftData, {
        ...baseInput,
        Sql: smokeTestViewSql,
    });

    for (const granteeUser of granteeUsers) {
        const quotedGranteeUser = quoteIdentifier(granteeUser);
        await runRedshiftStatement(redshiftData, {
            ...baseInput,
            Sql: `GRANT USAGE ON SCHEMA ${quotedReportingSchema} TO ${quotedGranteeUser}`,
        });
        await runRedshiftStatement(redshiftData, {
            ...baseInput,
            Sql: `GRANT SELECT ON ALL TABLES IN SCHEMA ${quotedReportingSchema} TO ${quotedGranteeUser}`,
        });
        await runRedshiftStatement(redshiftData, {
            ...baseInput,
            Sql: `GRANT SELECT ON ${quotedReportingSchema}.${quotedSmokeTestView} TO ${quotedGranteeUser}`,
        });
    }

    if (event.integrationArn && event.rdsDbName) {
        const integrationId = event.integrationArn.split(":").pop();
        const rdsDbName = assertRequiredString(event.rdsDbName, "rdsDbName");

        const dbCheck = await runRedshiftStatement(
            redshiftData,
            { ...baseInput, Sql: `SELECT 1 FROM pg_database WHERE datname = '${escapeSqlLiteral(rdsDbName)}'` },
            { fetchResult: true }
        );
        const dbExists = (dbCheck.Records?.length ?? 0) > 0;

        if (!dbExists) {
            await runRedshiftStatement(redshiftData, {
                ...baseInput,
                Sql: `CREATE DATABASE "${rdsDbName}" FROM INTEGRATION '${integrationId}' DATABASE ${quoteIdentifier(rdsDbName)}`,
            });
        }

        for (const granteeUser of granteeUsers) {
            const quotedGranteeUser = quoteIdentifier(granteeUser);
            await runRedshiftStatement(
                redshiftData,
                { ...baseInput, Database: rdsDbName, Sql: `GRANT USAGE ON SCHEMA public TO ${quotedGranteeUser}` }
            );
            await runRedshiftStatement(
                redshiftData,
                { ...baseInput, Database: rdsDbName, Sql: `GRANT SELECT ON ALL TABLES IN SCHEMA public TO ${quotedGranteeUser}` }
            );
            await runRedshiftStatement(
                redshiftData,
                { ...baseInput, Database: rdsDbName, Sql: `ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ${quotedGranteeUser}` }
            );
        }
    }

    return {
        status: "ok",
        readerUsername,
        iamDbUser,
        reportingSchema,
        smokeTestViewName,
    };
};
