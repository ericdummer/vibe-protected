import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as random from "@pulumi/random";
import * as std from "@pulumi/std";
import * as dockerBuild from "@pulumi/docker-build";
import { StackContext } from "../context";

export interface ContainerDatabaseNetworkInputs {
    vpcId: pulumi.Input<string>;
    privateSubnetIds: pulumi.Input<string>[];
    sgEcsInstancesId: pulumi.Input<string>;
}

export interface ContainerDatabaseArgs {
    network: ContainerDatabaseNetworkInputs;
    dbName: string;
    dbUsername: string;
    dbPort: number;
    ecsClusterArn: pulumi.Input<string>;
    capacityProviderName?: pulumi.Input<string | undefined>;
    dbSecretRecoveryWindowInDays?: number;
}

export class ContainerDatabaseComponent extends pulumi.ComponentResource {
    public readonly clusterEndpoint: pulumi.Output<string>;
    public readonly clusterResourceId: pulumi.Output<string>;
    public readonly appDatabaseArn: pulumi.Output<string>;
    public readonly appDbUsername: string;
    public readonly migrateDbUsername: string;
    public readonly dbUseIamAuth: boolean;
    public readonly dbName: string;
    public readonly dbPort: number;

    constructor(name: string, ctx: StackContext, args: ContainerDatabaseArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:ContainerDatabaseComponent", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;
        const dbSecretRecoveryWindowInDays = args.dbSecretRecoveryWindowInDays ?? 0;

        // ── Random password (stable per stack, random per environment) ─────────

        const dbPassword = new random.RandomPassword("db_password", {
            length: 32,
            special: true,
            overrideSpecial: "!#$%&*()-_=+[]{}<>:?",
        }, { parent: this });

        // ── Task execution role ───────────────────────────────────────────────

        const execRole = new aws.iam.Role("exec", {
            name: `${namePrefix}-container-db-exec`,
            assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "ecs-tasks.amazonaws.com" }),
            tags: commonTags,
        }, { parent: this });

        new aws.iam.RolePolicyAttachment("exec_managed", {
            role: execRole.name,
            policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
        }, { parent: this });

        // Grant execution role access to CloudWatch logs (required for awslogs driver)
        new aws.iam.RolePolicy("exec_logs", {
            name: `${namePrefix}-container-db-exec-logs`,
            role: execRole.id,
            policy: pulumi.jsonStringify({
                Version: "2012-10-17",
                Statement: [{
                    Effect: "Allow",
                    Action: ["logs:CreateLogStream", "logs:PutLogEvents"],
                    Resource: "*",
                }],
            }),
        }, { parent: this });

        // ── Task role (ECS Exec / break glass) ────────────────────────────────

        const taskRole = new aws.iam.Role("task", {
            name: `${namePrefix}-container-db-task`,
            assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "ecs-tasks.amazonaws.com" }),
            tags: commonTags,
        }, { parent: this });

        // SSM messages permissions required for `aws ecs execute-command` (ECS Exec)
        new aws.iam.RolePolicy("task_ssm", {
            name: `${namePrefix}-container-db-task-ssm`,
            role: taskRole.id,
            policy: pulumi.jsonStringify({
                Version: "2012-10-17",
                Statement: [{
                    Effect: "Allow",
                    Action: [
                        "ssmmessages:CreateControlChannel",
                        "ssmmessages:CreateDataChannel",
                        "ssmmessages:OpenControlChannel",
                        "ssmmessages:OpenDataChannel",
                    ],
                    Resource: "*",
                }],
            }),
        }, { parent: this });

        // ── CloudWatch log group ──────────────────────────────────────────────

        const logGroup = new aws.cloudwatch.LogGroup("logs", {
            name: `/ecs/${namePrefix}/postgres`,
            retentionInDays: 7,
            tags: commonTags,
        }, { parent: this });

        // ── CloudMap private DNS namespace ────────────────────────────────────
        // Creates a Route 53 private hosted zone: db.<namePrefix>.local
        // Tasks register A records pointing to the EC2 host's private IP.

        const dnsNamespace = new aws.servicediscovery.PrivateDnsNamespace("db-namespace", {
            name: `db.${namePrefix}.local`,
            vpc: args.network.vpcId,
            description: `Private DNS for ${namePrefix} container database`,
            tags: commonTags,
        }, { parent: this });

        const sdService = new aws.servicediscovery.Service("db-sd", {
            name: "postgres",
            dnsConfig: {
                namespaceId: dnsNamespace.id,
                // A record so standard DNS lookups resolve "postgres.db.<ns>.local" to the EC2 host IP.
                // SRV records only work with service-discovery-aware clients; psycopg2 does a plain A lookup.
                dnsRecords: [{ type: "A", ttl: 10 }],
                routingPolicy: "MULTIVALUE",
            },
            forceDestroy: true,
            tags: commonTags,
        }, { parent: this });

        // ── ECR — mirror postgres image so the EC2 instance can pull via VPC endpoint ──
        // The EC2 egress SG only allows HTTPS to the VPC CIDR + S3 prefix list,
        // so Docker Hub pulls time out. Pulumi pulls the image locally and pushes to ECR.

        const postgresEcrRepo = new aws.ecr.Repository("postgres", {
            name: `${namePrefix}-postgres`,
            imageTagMutability: "MUTABLE",
            forceDelete: true,
            imageScanningConfiguration: { scanOnPush: true },
            encryptionConfigurations: [{ encryptionType: "AES256" }],
            tags: commonTags,
        }, { parent: this });

        const ecrAuth = aws.ecr.getAuthorizationTokenOutput({
            registryId: postgresEcrRepo.registryId,
        });

        const postgresImage = new dockerBuild.Image("postgres", {
            tags: [pulumi.interpolate`${postgresEcrRepo.repositoryUrl}:18-alpine`],
            context: { location: "../components/container-database" },
            dockerfile: { location: "../components/container-database/Dockerfile" },
            platforms: [dockerBuild.Platform.Linux_amd64],
            push: true,
            registries: [{
                address: postgresEcrRepo.repositoryUrl,
                username: ecrAuth.userName,
                password: ecrAuth.password,
            }],
        }, { parent: this });

        // ── ECS Task Definition ───────────────────────────────────────────────
        // awsvpc mode: task gets its own ENI + IP, Cloud Map A record resolves to that IP.
        // SSM ECS Exec port forwarding still works with awsvpc + enableExecuteCommand.

        const taskDef = new aws.ecs.TaskDefinition("postgres", {
            family: `${namePrefix}-postgres`,
            networkMode: "awsvpc",
            executionRoleArn: execRole.arn,
            taskRoleArn: taskRole.arn,
            containerDefinitions: pulumi.jsonStringify([{
                name: "postgres",
                image: postgresImage.ref,
                essential: true,
                memory: 512,
                portMappings: [{
                    containerPort: args.dbPort,
                    protocol: "tcp",
                }],
                environment: [
                    { name: "POSTGRES_DB",       value: args.dbName },
                    { name: "POSTGRES_USER",     value: args.dbUsername },
                    { name: "POSTGRES_PASSWORD", value: dbPassword.result },
                ],
                healthCheck: {
                    command:     ["CMD-SHELL", `pg_isready -U ${args.dbUsername} -d ${args.dbName}`],
                    interval:    10,
                    timeout:     5,
                    retries:     5,
                    startPeriod: 30,
                },
                logConfiguration: {
                    logDriver: "awslogs",
                    options: {
                        "awslogs-group":         logGroup.name,
                        "awslogs-region":        awsRegion,
                        "awslogs-stream-prefix": "postgres",
                    },
                },
            }]),
            tags: commonTags,
        }, { parent: this });

        // ── ECS Service ───────────────────────────────────────────────────────
        // Singleton (desiredCount: 1). deploymentMinimumHealthyPercent: 0 allows
        // the old task to stop before the new one starts — required when the host
        // port is fixed (two tasks can't share the same host port).

        const capacityProviderStrategies = args.capacityProviderName
            ? [pulumi.output(args.capacityProviderName).apply(cp =>
                ({ capacityProvider: cp as string, weight: 1, base: 0 })
              )]
            : undefined;

        new aws.ecs.Service("postgres", {
            name: `${namePrefix}-postgres`,
            cluster: args.ecsClusterArn,
            taskDefinition: taskDef.arn,
            desiredCount: 1,
            enableExecuteCommand: true,
            deploymentMinimumHealthyPercent: 0,
            deploymentMaximumPercent: 100,
            capacityProviderStrategies: capacityProviderStrategies as any,
            networkConfiguration: {
                subnets: args.network.privateSubnetIds,
                securityGroups: [args.network.sgEcsInstancesId],
                assignPublicIp: false,
            },
            serviceRegistries: {
                registryArn: sdService.arn,
            },
            tags: commonTags,
        }, { parent: this });

        // ── Secrets Manager — same schema as DatabaseComponent (dbUseIamAuth=false) ─
        // The existing EcsServiceComponent reads { database_url } from this secret
        // when dbUseIamAuth is false — no changes needed in the backend stack.

        const dnsName = pulumi.interpolate`postgres.db.${namePrefix}.local`;

        const appSecret = new aws.secretsmanager.Secret("app_database", {
            name: `${namePrefix}/app/database`,
            recoveryWindowInDays: dbSecretRecoveryWindowInDays,
            tags: commonTags,
        }, { parent: this });

        new aws.secretsmanager.SecretVersion("app_database", {
            secretId: appSecret.id,
            secretString: pulumi.jsonStringify(std.mergeOutput({
                input: [
                    {
                        engine: "postgresql",
                        host: dnsName,
                        port: String(args.dbPort),
                        username: args.dbUsername,
                        dbname: args.dbName,
                        password: dbPassword.result,
                        database_url: std.formatOutput({
                            input: "postgresql://%s:%s@%s:%d/%s",
                            args: [
                                std.urlencodeOutput({ input: args.dbUsername }).apply(r => r.result),
                                std.urlencodeOutput({ input: dbPassword.result }).apply(r => r.result),
                                dnsName,
                                args.dbPort,
                                args.dbName,
                            ],
                        }).apply(r => r.result),
                    },
                ],
            }).apply(r => r.result)),
        }, { parent: this });

        // ── Expose outputs ────────────────────────────────────────────────────

        this.clusterEndpoint = dnsName;
        this.clusterResourceId = pulumi.output("container-db"); // unused when dbUseIamAuth=false
        this.appDatabaseArn = appSecret.arn;
        this.appDbUsername = args.dbUsername;
        this.migrateDbUsername = args.dbUsername;
        this.dbUseIamAuth = false;
        this.dbName = args.dbName;
        this.dbPort = args.dbPort;

        this.registerOutputs({
            clusterEndpoint:   this.clusterEndpoint,
            clusterResourceId: this.clusterResourceId,
            appDatabaseArn:    this.appDatabaseArn,
            appDbUsername:     this.appDbUsername,
            migrateDbUsername: this.migrateDbUsername,
            dbUseIamAuth:      this.dbUseIamAuth,
            dbName:            this.dbName,
            dbPort:            this.dbPort,
        });
    }
}
