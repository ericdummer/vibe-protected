import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as random from "@pulumi/random";
import * as std from "@pulumi/std";
import { StackContext } from "../context";

export interface DatabaseNetworkInputs {
    vpcId: pulumi.Input<string>;
    privateSubnetIds: pulumi.Input<string>[];
    sgDbId: pulumi.Input<string>;
    sgRedshiftId?: pulumi.Input<string | undefined>;
    sgVpcEndpointsId: pulumi.Input<string>;
}

export interface DatabaseArgs {
    network: DatabaseNetworkInputs;
    dbName: string;
    dbUsername: string;
    appDbUsername: string;
    migrateDbUsername: string;
    dbPort: number;
    dbEngineVersion?: string;
    dbParameterGroupFamily: string;
    dbServerlessMinCapacity: number;
    dbServerlessMaxCapacity: number;
    dbBackupRetentionPeriod: number;
    dbPubliclyAccessible: boolean;
    dbDeletionProtection: boolean;
    dbSkipFinalSnapshot: boolean;
    dbPerformanceInsightsEnabled: boolean;
    dbUseIamAuth: boolean;
    dbEnableCloudwatchLogs: boolean;
    dbSecretRecoveryWindowInDays: number;
    breakglassAllowedPrincipalArns: string[];
    enableRedshift: boolean;
    redshiftPort: number;
    redshiftDatabaseName: string;
    redshiftAdminUsername: string;
    redshiftReaderUsername: string;
    redshiftWorkgroupBaseCapacity: number;
    redshiftWorkgroupMaxCapacity: number;
    redshiftPubliclyAccessible: boolean;
    redshiftReportingSchema: string;
    redshiftSmokeTestView: string;
    redshiftExcludedTables: string[];
}

function truncateIdentifier(value: string, maxLength: number): string {
    return value.length <= maxLength ? value : value.slice(0, maxLength);
}

export class DatabaseComponent extends pulumi.ComponentResource {
    public readonly clusterEndpoint: pulumi.Output<string>;
    public readonly clusterResourceId: pulumi.Output<string>;
    public readonly appDatabaseArn: pulumi.Output<string>;
    public readonly breakglassDatabaseArn: pulumi.Output<string>;
    public readonly redshiftIntegrationArn: pulumi.Output<string | undefined>;
    public readonly redshiftWorkgroupArn: pulumi.Output<string | undefined>;
    public readonly redshiftWorkgroupName: pulumi.Output<string | undefined>;
    public readonly redshiftEndpoint: pulumi.Output<string | undefined>;
    public readonly redshiftPort: pulumi.Output<number | undefined>;
    public readonly redshiftDatabaseName: pulumi.Output<string | undefined>;
    public readonly redshiftDbUser: pulumi.Output<string | undefined>;
    public readonly redshiftReportingSchema: pulumi.Output<string | undefined>;
    public readonly redshiftSmokeTestView: pulumi.Output<string | undefined>;
    public readonly redshiftAdminPasswordSecretArn: pulumi.Output<string | undefined>;
    public readonly appDbUsername: string;
    public readonly migrateDbUsername: string;
    public readonly dbUseIamAuth: boolean;
    public readonly dbName: string;
    public readonly dbPort: number;

    constructor(name: string, ctx: StackContext, args: DatabaseArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:DatabaseComponent", name, {}, opts);

        const { namePrefix, commonTags } = ctx;

        // ── Random password ───────────────────────────────────────────────────

        const dbPassword = new random.RandomPassword("db_password", {
            length: 32,
            special: true,
            overrideSpecial: "!#$%&*()-_=+[]{}<>:?",
        }, { parent: this });

        // ── Subnet & parameter groups ─────────────────────────────────────────

        const appSubnetGroup = new aws.rds.SubnetGroup("app", {
            name: `${namePrefix}-db-subnets`,
            subnetIds: args.network.privateSubnetIds,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-db-subnets` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        const appParameterGroup = new aws.rds.ClusterParameterGroup("app", {
            name: `${namePrefix}-aurora-postgres`,
            family: args.dbParameterGroupFamily,
            description: `Cluster parameter group for ${namePrefix} Aurora PostgreSQL.`,
            parameters: args.enableRedshift ? [
                { name: "rds.logical_replication", value: "1", applyMethod: "pending-reboot" },
                { name: "aurora.enhanced_logical_replication", value: "1", applyMethod: "pending-reboot" },
                { name: "aurora.logical_replication_backup", value: "0", applyMethod: "pending-reboot" },
                { name: "aurora.logical_replication_globaldb", value: "0", applyMethod: "pending-reboot" },
            ] : undefined,
            tags: commonTags,
        }, { parent: this });

        // ── Aurora Serverless v2 cluster ──────────────────────────────────────

        const dbCluster = new aws.rds.Cluster("app", {
            clusterIdentifier: `${namePrefix}-postgres`,
            engine: "aurora-postgresql",
            engineVersion: args.dbEngineVersion,
            databaseName: args.dbName,
            masterUsername: args.dbUsername,
            masterPassword: dbPassword.result,
            dbSubnetGroupName: appSubnetGroup.name,
            dbClusterParameterGroupName: appParameterGroup.name,
            vpcSecurityGroupIds: [args.network.sgDbId],
            storageEncrypted: true,
            backupRetentionPeriod: args.dbBackupRetentionPeriod,
            port: args.dbPort,
            deletionProtection: args.dbDeletionProtection,
            skipFinalSnapshot: args.dbSkipFinalSnapshot,
            finalSnapshotIdentifier: args.dbSkipFinalSnapshot ? undefined : `${namePrefix}-postgres-final`,
            copyTagsToSnapshot: true,
            enabledCloudwatchLogsExports: args.dbEnableCloudwatchLogs ? ["postgresql"] : [],
            iamDatabaseAuthenticationEnabled: args.dbUseIamAuth,
            enableHttpEndpoint: true,
            serverlessv2ScalingConfiguration: {
                minCapacity: args.dbServerlessMinCapacity,
                maxCapacity: args.dbServerlessMaxCapacity,
            },
            applyImmediately: false,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-postgres` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        const dbClusterInstance = new aws.rds.ClusterInstance("app", {
            identifier: `${namePrefix}-postgres-1`,
            clusterIdentifier: dbCluster.id,
            instanceClass: "db.serverless",
            engine: "aurora-postgresql",
            engineVersion: dbCluster.engineVersion,
            publiclyAccessible: args.dbPubliclyAccessible,
            performanceInsightsEnabled: args.dbPerformanceInsightsEnabled,
            autoMinorVersionUpgrade: true,
            applyImmediately: false,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-postgres-1` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        // ── Secrets Manager — app secret ──────────────────────────────────────

        const appDatabase = new aws.secretsmanager.Secret("app_database", {
            name: `${namePrefix}/app/database`,
            recoveryWindowInDays: args.dbSecretRecoveryWindowInDays,
            tags: commonTags,
        }, { parent: this });

        new aws.secretsmanager.SecretVersion("app_database", {
            secretId: appDatabase.id,
            secretString: pulumi.jsonStringify(std.mergeOutput({
                input: [
                    {
                        engine: "aurora-postgresql",
                        host: dbCluster.endpoint,
                        port: String(args.dbPort),
                        username: args.dbUseIamAuth ? args.appDbUsername : args.dbUsername,
                        dbname: args.dbName,
                    },
                    args.dbUseIamAuth ? {} : {
                        password: dbPassword.result,
                        database_url: std.formatOutput({
                            input: "postgresql://%s:%s@%s:%d/%s",
                            args: [
                                std.urlencodeOutput({ input: args.dbUsername }).apply(invoke => invoke.result),
                                std.urlencodeOutput({ input: dbPassword.result }).apply(invoke => invoke.result),
                                dbCluster.endpoint,
                                args.dbPort,
                                args.dbName,
                            ],
                        }).apply(invoke => invoke.result),
                    },
                ],
            }).apply(invoke => invoke.result)),
        }, { parent: this });

        // ── Secrets Manager — breakglass secret ───────────────────────────────

        const breakglassDatabase = new aws.secretsmanager.Secret("breakglass_database", {
            name: `${namePrefix}/breakglass/database`,
            recoveryWindowInDays: args.dbSecretRecoveryWindowInDays,
            tags: commonTags,
        }, { parent: this });

        new aws.secretsmanager.SecretVersion("breakglass_database", {
            secretId: breakglassDatabase.id,
            secretString: pulumi.jsonStringify({
                engine: "aurora-postgresql",
                host: dbCluster.endpoint,
                port: String(args.dbPort),
                username: args.dbUsername,
                password: dbPassword.result,
                dbname: args.dbName,
                database_url: std.formatOutput({
                    input: "postgresql://%s:%s@%s:%d/%s",
                    args: [
                        std.urlencodeOutput({ input: args.dbUsername }).apply(invoke => invoke.result),
                        std.urlencodeOutput({ input: dbPassword.result }).apply(invoke => invoke.result),
                        dbCluster.endpoint,
                        args.dbPort,
                        args.dbName,
                    ],
                }).apply(invoke => invoke.result),
            }),
        }, { parent: this });

        if (args.breakglassAllowedPrincipalArns.length > 0) {
            new aws.secretsmanager.SecretPolicy("breakglass_database", {
                secretArn: breakglassDatabase.arn,
                policy: JSON.stringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Sid: "AllowBreakglassAccess",
                        Effect: "Allow",
                        Principal: { AWS: args.breakglassAllowedPrincipalArns },
                        Action: ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"],
                        Resource: "*",
                    }],
                }),
            }, { parent: this });
        }

        let redshiftWorkgroupArn: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftWorkgroupName: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftEndpoint: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftPort: pulumi.Output<number | undefined> = pulumi.output<number | undefined>(undefined);
        let redshiftIntegrationArn: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftDatabaseName: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftDbUser: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftReportingSchema: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftSmokeTestView: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);
        let redshiftAdminPasswordSecretArn: pulumi.Output<string | undefined> = pulumi.output<string | undefined>(undefined);

        if (args.enableRedshift) {
            const current = aws.getCallerIdentityOutput({});
            const redshiftNamespaceName = `${namePrefix}-redshift`;
            const redshiftWorkgroupResourceName = `${namePrefix}-analytics`;
            const redshiftIntegrationName = truncateIdentifier(`${namePrefix}-zetl`, 19);

            const redshiftNamespace = new aws.redshiftserverless.Namespace("redshift", {
                namespaceName: redshiftNamespaceName,
                adminUsername: args.redshiftAdminUsername,
                dbName: args.redshiftDatabaseName,
                manageAdminPassword: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: redshiftNamespaceName }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            const redshiftWorkgroup = new aws.redshiftserverless.Workgroup("redshift", {
                namespaceName: redshiftNamespace.namespaceName,
                workgroupName: redshiftWorkgroupResourceName,
                baseCapacity: args.redshiftWorkgroupBaseCapacity,
                maxCapacity: args.redshiftWorkgroupMaxCapacity,
                port: args.redshiftPort,
                publiclyAccessible: args.redshiftPubliclyAccessible,
                enhancedVpcRouting: true,
                securityGroupIds: [args.network.sgRedshiftId as pulumi.Input<string>],
                subnetIds: args.network.privateSubnetIds,
                configParameters: [{
                    parameterKey: "enable_case_sensitive_identifier",
                    parameterValue: "true",
                }],
                tags: std.mergeOutput({
                    input: [commonTags, { name: redshiftWorkgroupResourceName }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            const redshiftResourcePolicy = new aws.redshift.ResourcePolicy("redshift", {
                resourceArn: redshiftNamespace.arn,
                policy: pulumi.all([current, dbCluster.arn, redshiftNamespace.arn]).apply(([caller, clusterArn, namespaceArn]) =>
                    JSON.stringify({
                        Version: "2012-10-17",
                        Statement: [
                            {
                                Effect: "Allow",
                                Principal: { Service: "redshift.amazonaws.com" },
                                Action: "redshift:AuthorizeInboundIntegration",
                                Resource: namespaceArn,
                                Condition: {
                                    StringEquals: {
                                        "aws:SourceArn": clusterArn,
                                    },
                                },
                            },
                            {
                                Effect: "Allow",
                                Principal: { AWS: `arn:aws:iam::${caller.accountId}:root` },
                                Action: "redshift:CreateInboundIntegration",
                                Resource: namespaceArn,
                            },
                        ],
                    })
                ),
            }, { parent: this });

            // NOTE: Aurora PostgreSQL zero-ETL integration requires THREE-PART filter patterns:
            //   database_name.schema_name.table_name
            // AWS requires at least one `include` statement — exclude-only or no filter is rejected.
            // Allowed chars: [a-zA-Z0-9_ "\\\-$,*.:?+\/] — `*` is the wildcard, not `%`.
            const redshiftIntegration = new aws.rds.Integration("redshift", {
                integrationName: redshiftIntegrationName,
                dataFilter: [
                    `include: ${args.dbName}.*.*`,
                    ...args.redshiftExcludedTables.map(t => `exclude: ${args.dbName}.public.${t}`),
                ].join(", "),
                sourceArn: dbCluster.arn,
                targetArn: redshiftNamespace.arn,
            }, { parent: this, dependsOn: [dbClusterInstance, redshiftWorkgroup, redshiftResourcePolicy] });

            const redshiftEndpointAddress = redshiftWorkgroup.endpoints.apply(endpoints => endpoints[0].address);

            const redshiftProvisionerRole = new aws.iam.Role("redshift_provisioner", {
                name: `${namePrefix}-redshift-provisioner`,
                assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "lambda.amazonaws.com" }),
                managedPolicyArns: [
                    "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
                ],
                tags: commonTags,
            }, { parent: this });

            new aws.iam.RolePolicy("redshift_provisioner", {
                name: `${namePrefix}-redshift-provisioner`,
                role: redshiftProvisionerRole.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [
                        {
                            Effect: "Allow",
                            Action: ["secretsmanager:GetSecretValue"],
                            Resource: [redshiftNamespace.adminPasswordSecretArn],
                        },
                        {
                            Effect: "Allow",
                            Action: [
                                "redshift-data:BatchExecuteStatement",
                                "redshift-data:CancelStatement",
                                "redshift-data:DescribeStatement",
                                "redshift-data:ExecuteStatement",
                                "redshift-data:GetStatementResult",
                            ],
                            Resource: "*",
                        },
                        {
                            Effect: "Allow",
                            Action: ["sqlworkbench:CreateAccount"],
                            Resource: "*",
                        },
                    ],
                }),
            }, { parent: this });

            const redshiftProvisionerFn = new aws.lambda.Function("redshift_provisioner", {
                name: `${namePrefix}-redshift-provisioner`,
                runtime: "nodejs20.x",
                handler: "index.redshiftHandler",
                role: redshiftProvisionerRole.arn,
                code: new pulumi.asset.FileArchive("../provisioner"),
                timeout: 120,
                tags: commonTags,
            }, { parent: this, dependsOn: [redshiftWorkgroup] });

            new aws.lambda.Invocation("redshift_provisioner", {
                functionName: redshiftProvisionerFn.name,
                input: pulumi
                    .all([
                        redshiftNamespace.adminPasswordSecretArn,
                        redshiftWorkgroup.workgroupName,
                        redshiftIntegration.arn,
                    ])
                    .apply(([adminSecretArn, workgroupName, integrationArn]) =>
                        JSON.stringify({
                            adminSecretArn,
                            workgroupName,
                            databaseName: args.redshiftDatabaseName,
                            readerUsername: args.redshiftReaderUsername,
                            iamDbUser: `IAMR:${namePrefix}-ecs-task`,
                            reportingSchema: args.redshiftReportingSchema,
                            smokeTestViewName: args.redshiftSmokeTestView,
                            integrationArn,
                            rdsDbName: args.dbName,
                        })
                    ),
                triggers: {
                    workgroupName: redshiftWorkgroup.workgroupName,
                    databaseName: args.redshiftDatabaseName,
                    readerUsername: args.redshiftReaderUsername,
                    iamDbUser: `IAMR:${namePrefix}-ecs-task`,
                    reportingSchema: args.redshiftReportingSchema,
                    smokeTestView: args.redshiftSmokeTestView,
                    rdsDbName: args.dbName,
                },
            }, { parent: this, dependsOn: [redshiftWorkgroup, redshiftIntegration] });

            redshiftWorkgroupArn = redshiftWorkgroup.arn;
            redshiftWorkgroupName = redshiftWorkgroup.workgroupName;
            redshiftEndpoint = redshiftEndpointAddress;
            redshiftPort = pulumi.output(args.redshiftPort);
            redshiftIntegrationArn = redshiftIntegration.arn;
            redshiftDatabaseName = pulumi.output(args.redshiftDatabaseName);
            redshiftDbUser = pulumi.output(args.redshiftReaderUsername);
            redshiftReportingSchema = pulumi.output(args.redshiftReportingSchema);
            redshiftSmokeTestView = pulumi.output(args.redshiftSmokeTestView);
            redshiftAdminPasswordSecretArn = redshiftNamespace.adminPasswordSecretArn;
        }

        // ── DB Provisioner Lambda (only when dbUseIamAuth) ────────────────────
        // Creates appDbUsername and migrateDbUsername PostgreSQL users.
        // Runs once during `pulumi up` after the cluster is ready.

        if (args.dbUseIamAuth) {
            const dbProvisionerSg = new aws.ec2.SecurityGroup("db_provisioner", {
                name: `${namePrefix}-db-provisioner`,
                vpcId: args.network.vpcId,
                egress: [{
                    fromPort: 0,
                    toPort: 0,
                    protocol: "-1",
                    cidrBlocks: ["0.0.0.0/0"],
                    description: "Allow all egress",
                }],
                tags: std.mergeOutput({
                    input: [commonTags, { Name: `${namePrefix}-db-provisioner` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            // Allow the provisioner Lambda to reach the Secrets Manager VPC interface endpoint.
            new aws.ec2.SecurityGroupRule("vpc_endpoints_from_provisioner", {
                type: "ingress",
                fromPort: 443,
                toPort: 443,
                protocol: "tcp",
                sourceSecurityGroupId: dbProvisionerSg.id,
                securityGroupId: args.network.sgVpcEndpointsId,
                description: "DB provisioner Lambda to Secrets Manager VPC endpoint",
            }, { parent: this });

            const dbFromProvisioner = new aws.ec2.SecurityGroupRule("db_from_provisioner", {
                type: "ingress",
                fromPort: args.dbPort,
                toPort: args.dbPort,
                protocol: "tcp",
                sourceSecurityGroupId: dbProvisionerSg.id,
                securityGroupId: args.network.sgDbId,
                description: "DB provisioner Lambda to RDS",
            }, { parent: this });

            const dbProvisionerRole = new aws.iam.Role("db_provisioner", {
                name: `${namePrefix}-db-provisioner`,
                assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "lambda.amazonaws.com" }),
                managedPolicyArns: [
                    "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole",
                ],
                tags: commonTags,
            }, { parent: this });

            new aws.iam.RolePolicy("db_provisioner_secrets", {
                name: `${namePrefix}-db-provisioner-secrets`,
                role: dbProvisionerRole.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: ["secretsmanager:GetSecretValue"],
                        Resource: [breakglassDatabase.arn],
                    }],
                }),
            }, { parent: this });

            const dbProvisionerFn = new aws.lambda.Function("db_provisioner", {
                name: `${namePrefix}-db-provisioner`,
                runtime: "nodejs20.x",
                handler: "index.handler",
                role: dbProvisionerRole.arn,
                code: new pulumi.asset.FileArchive("../provisioner"),
                timeout: 60,
                vpcConfig: {
                    subnetIds: args.network.privateSubnetIds,
                    securityGroupIds: [dbProvisionerSg.id],
                },
                tags: commonTags,
            }, { parent: this, dependsOn: [dbClusterInstance] });

            new aws.lambda.Invocation("db_provisioner", {
                functionName: dbProvisionerFn.name,
                input: pulumi.all([breakglassDatabase.arn]).apply(([secretArn]) =>
                    JSON.stringify({ secretArn, appDbUsername: args.appDbUsername, migrateDbUsername: args.migrateDbUsername })
                ),
                triggers: {
                    clusterResourceId: dbCluster.clusterResourceId,
                    appDbUsername: args.appDbUsername,
                    migrateDbUsername: args.migrateDbUsername,
                },
            }, { parent: this, dependsOn: [dbClusterInstance, dbFromProvisioner] });
        }

        // ── Expose outputs ────────────────────────────────────────────────────

        this.clusterEndpoint = dbCluster.endpoint;
        this.clusterResourceId = dbCluster.clusterResourceId;
        this.appDatabaseArn = appDatabase.arn;
        this.breakglassDatabaseArn = breakglassDatabase.arn;
        this.redshiftIntegrationArn = redshiftIntegrationArn;
        this.redshiftWorkgroupArn = redshiftWorkgroupArn;
        this.redshiftWorkgroupName = redshiftWorkgroupName;
        this.redshiftEndpoint = redshiftEndpoint;
        this.redshiftPort = redshiftPort;
        this.redshiftDatabaseName = redshiftDatabaseName;
        this.redshiftDbUser = redshiftDbUser;
        this.redshiftReportingSchema = redshiftReportingSchema;
        this.redshiftSmokeTestView = redshiftSmokeTestView;
        this.redshiftAdminPasswordSecretArn = redshiftAdminPasswordSecretArn;
        this.appDbUsername = args.appDbUsername;
        this.migrateDbUsername = args.migrateDbUsername;
        this.dbUseIamAuth = args.dbUseIamAuth;
        this.dbName = args.dbName;
        this.dbPort = args.dbPort;

        this.registerOutputs({
            clusterEndpoint: this.clusterEndpoint,
            clusterResourceId: this.clusterResourceId,
            appDatabaseArn: this.appDatabaseArn,
            breakglassDatabaseArn: this.breakglassDatabaseArn,
            redshiftIntegrationArn: this.redshiftIntegrationArn,
            redshiftWorkgroupArn: this.redshiftWorkgroupArn,
            redshiftWorkgroupName: this.redshiftWorkgroupName,
            redshiftEndpoint: this.redshiftEndpoint,
            redshiftPort: this.redshiftPort,
            redshiftDatabaseName: this.redshiftDatabaseName,
            redshiftDbUser: this.redshiftDbUser,
            redshiftReportingSchema: this.redshiftReportingSchema,
            redshiftSmokeTestView: this.redshiftSmokeTestView,
            redshiftAdminPasswordSecretArn: this.redshiftAdminPasswordSecretArn,
            appDbUsername: this.appDbUsername,
            migrateDbUsername: this.migrateDbUsername,
            dbUseIamAuth: this.dbUseIamAuth,
            dbName: this.dbName,
            dbPort: this.dbPort,
        });
    }
}
