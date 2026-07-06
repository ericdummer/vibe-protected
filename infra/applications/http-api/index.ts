import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import { StackContext } from "../../components/context";
import { IngressComponent } from "../../components/ingress";
import { EcsServiceComponent } from "../../components/ecs-service";
import { ObservabilityComponent } from "../../components/observability";
import { DnsComponent } from "../../components/dns";

export interface HttpApiNetworkInputs {
    vpcId: pulumi.Input<string>;
    vpcCidrBlock: pulumi.Input<string>;
    publicSubnetIds: pulumi.Input<string>[];
    privateSubnetIds: pulumi.Input<string>[];
    sgAlbId: pulumi.Input<string>;
    sgEcsTasksId: pulumi.Input<string>;
    sgEcsInstancesId?: pulumi.Input<string | undefined>;
}

export interface HttpApiDatabaseInputs {
    appDatabaseArn: pulumi.Input<string>;
    redshiftWorkgroupArn?: pulumi.Input<string | undefined>;
    redshiftWorkgroupName?: pulumi.Input<string | undefined>;
    redshiftEndpoint?: pulumi.Input<string | undefined>;
    redshiftPort?: pulumi.Input<number | undefined>;
    redshiftDatabaseName?: pulumi.Input<string | undefined>;
    redshiftDbUser?: pulumi.Input<string | undefined>;
    redshiftReportingSchema?: pulumi.Input<string | undefined>;
    redshiftSmokeTestView?: pulumi.Input<string | undefined>;
    clusterResourceId: pulumi.Input<string>;
    appDbUsername: string;
    migrateDbUsername: string;
    dbUseIamAuth: boolean;
}

export interface HttpApiArgs {
    network: HttpApiNetworkInputs;
    database?: HttpApiDatabaseInputs;
    // Service identity
    serviceName: string;
    containerPort: number;
    healthCheckPath: string;
    containerName: string;
    appEnvironment: Record<string, string>;
    // ECS
    ecsLaunchType: string;
    taskCpu: number;
    taskMemory: number;
    assignPublicIp: boolean;
    ecsServiceDesiredCount: number;
    ecsServiceMinCapacity: number;
    ecsServiceMaxCapacity: number;
    cpuTargetValue: number;
    memoryTargetValue: number;
    waitForSteadyState: boolean;
    enableContainerInsights: boolean;
    ecsClusterName?: string;
    // EC2-specific (optional)
    ec2InstanceType?: string;
    ec2MarketType?: string;
    ec2DesiredCapacity?: number;
    ec2MinSize?: number;
    ec2MaxSize?: number;
    ecsOptimizedAmiSsmParameter?: string;
    ecsInstanceRootVolumeSize?: number;
    sshKeyName?: string;
    capacityProviderTargetCapacity?: number;
    capacityProviderManagedTerminationProtection?: string;
    // ALB / Ingress
    albEnableDeletionProtection: boolean;
    enableWaf: boolean;
    wafRateLimit: number;
    acmCertificateArn?: string;
    // Observability
    cloudwatchLogRetentionInDays: number;
    alarmTopicArn?: string;
    // ECR / Image
    ecrRepositoryName?: string;
    ecrForceDelete?: boolean;
    // Seeding
    allowSeeding: boolean;
    // Cognito (optional — add after CognitoComponent is deployed)
    cognito?: { cognitoSecretArn: pulumi.Input<string> };
    // EventBridge — when provided, grants events:PutEvents on this bus to the ECS task role
    eventBusArn?: pulumi.Input<string>;
    // DNS (optional)
    domainName?: string;
    cloudflareZoneId?: string;
    cloudflareProxied?: boolean;
    cloudflareApiToken?: string;
    // 0 = instant task removal (no draining); safe for ephemeral/stage. Default 30 for prod.
    deregistrationDelay?: number;
    // External ALB — when provided, skip IngressComponent creation.
    // The application creates its own target group + listener rule on the shared ALB.
    // Requires domainName and acmCertificateArn to be set.
    ingressInputs?: {
        albArn: pulumi.Input<string>;
        albDnsName: pulumi.Input<string>;
        httpsListenerArn: pulumi.Input<string>;
        albArnSuffix: pulumi.Input<string>;
    };
    // External cluster — when provided, passed through to EcsServiceComponent to skip creation.
    clusterArn?: pulumi.Input<string>;
    clusterName?: pulumi.Input<string>;
    capacityProviderName?: pulumi.Input<string | undefined>;
    // Service Connect — registers the API as "api" in the namespace
    serviceConnectNamespaceArn?: pulumi.Input<string>;
}

export class HttpApiApplication extends pulumi.ComponentResource {
    public readonly albArn: pulumi.Output<string>;
    public readonly albDnsName: pulumi.Output<string>;
    public readonly httpsListenerArn: pulumi.Output<string> | undefined;
    public readonly appUrl: pulumi.Output<string>;
    public readonly ecsClusterName: pulumi.Output<string>;
    public readonly ecsServiceName: pulumi.Output<string>;
    public readonly ecrRepositoryUrl: pulumi.Output<string>;
    public readonly containerImage: pulumi.Output<string>;
    public readonly ecsLogGroupName: pulumi.Output<string>;
    public readonly appTaskDefinitionFamily: pulumi.Output<string>;
    public readonly migrationTaskDefinitionFamily: pulumi.Output<string>;
    public readonly seedTaskDefinitionFamily: pulumi.Output<string> | undefined;
    public readonly appContainerName: string;
    public readonly ecsTasksSecurityGroupId: pulumi.Input<string>;

    constructor(name: string, ctx: StackContext, args: HttpApiArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:HttpApiApplication", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;
        const useEc2 = args.ecsLaunchType.toUpperCase() === "EC2";

        // ── Cross-component IAM ───────────────────────────────────────────────

        const ecsTaskAssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["ecs-tasks.amazonaws.com"] }],
            }],
        });

        const ec2AssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["ec2.amazonaws.com"] }],
            }],
        });

        // ECS Task Execution Role
        const ecsTaskExecution = new aws.iam.Role("ecs_task_execution", {
            name: `${namePrefix}-ecs-task-execution`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        new aws.iam.RolePolicyAttachment("ecs_task_execution_managed", {
            role: ecsTaskExecution.name,
            policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
        }, { parent: this });

        if (args.database || args.cognito) {
            const secretResources: pulumi.Input<string>[] = [];
            if (args.database) secretResources.push(args.database.appDatabaseArn);
            if (args.cognito) secretResources.push(args.cognito.cognitoSecretArn);

            new aws.iam.RolePolicy("ecs_task_execution_secrets", {
                name: `${namePrefix}-ecs-task-secrets`,
                role: ecsTaskExecution.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: ["secretsmanager:GetSecretValue", "kms:Decrypt"],
                        Resource: secretResources,
                    }],
                }),
            }, { parent: this });
        }

        // ECS Task Role (app)
        const ecsTask = new aws.iam.Role("ecs_task", {
            name: `${namePrefix}-ecs-task`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        // ECS Task Role (migrate)
        const ecsTaskMigrate = new aws.iam.Role("ecs_task_migrate", {
            name: `${namePrefix}-ecs-task-migrate`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        // RDS IAM auth policies (app task and migrate task)
        if (args.database?.dbUseIamAuth) {
            const current = aws.getCallerIdentityOutput({});

            new aws.iam.RolePolicy("ecs_task_rds_iam_auth", {
                name: `${namePrefix}-ecs-task-rds-iam-auth`,
                role: ecsTask.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: "rds-db:connect",
                        Resource: pulumi.all([current, args.database.clusterResourceId]).apply(
                            ([c, resourceId]) =>
                                `arn:aws:rds-db:${awsRegion}:${c.accountId}:dbuser:${resourceId}/${args.database!.appDbUsername}`
                        ),
                    }],
                }),
            }, { parent: this });

            new aws.iam.RolePolicy("ecs_task_migrate_rds_iam_auth", {
                name: `${namePrefix}-ecs-task-migrate-rds-iam-auth`,
                role: ecsTaskMigrate.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: "rds-db:connect",
                        Resource: pulumi.all([current, args.database.clusterResourceId]).apply(
                            ([c, resourceId]) =>
                                `arn:aws:rds-db:${awsRegion}:${c.accountId}:dbuser:${resourceId}/${args.database!.migrateDbUsername}`
                        ),
                    }],
                }),
            }, { parent: this });
        }

        // Cognito admin access — needed by the seed task to look up cognito_sub
        // via AdminGetUser. Scoped to this account's Cognito pools.
        if (args.cognito) {
            const current = aws.getCallerIdentityOutput({});
            new aws.iam.RolePolicy("ecs_task_cognito", {
                name: `${namePrefix}-ecs-task-cognito`,
                role: ecsTask.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: ["cognito-idp:AdminGetUser"],
                        Resource: current.apply(
                            c => `arn:aws:cognito-idp:${awsRegion}:${c.accountId}:userpool/*`
                        ),
                    }],
                }),
            }, { parent: this });
        }

        if (args.eventBusArn) {
            new aws.iam.RolePolicy("ecs_task_eventbridge", {
                name: `${namePrefix}-ecs-task-eventbridge`,
                role: ecsTask.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: ["events:PutEvents"],
                        Resource: args.eventBusArn,
                    }],
                }),
            }, { parent: this });
        }

        if (args.database?.redshiftWorkgroupArn) {
            new aws.iam.RolePolicy("ecs_task_redshift_iam_auth", {
                name: `${namePrefix}-ecs-task-redshift-iam-auth`,
                role: ecsTask.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: "redshift-serverless:GetCredentials",
                        Resource: "*",
                    }],
                }),
            }, { parent: this });
        }

        // EC2 instance role (only for EC2 launch type AND when EcsServiceComponent will create
        // the cluster inline — i.e. clusterArn is NOT provided externally).
        // When clusterArn is set, foundation already created the instance role for the cluster.
        let ecsInstanceProfileArn: pulumi.Output<string> | undefined;
        if (useEc2 && !args.clusterArn) {
            const ecsInstanceRole = new aws.iam.Role("ecs_instance-0", {
                name: `${namePrefix}-ecs-instance`,
                assumeRolePolicy: ec2AssumeRole.apply(d => d.json),
                tags: commonTags,
            }, { parent: this });

            new aws.iam.RolePolicyAttachment("ecs_instance_ecs-0", {
                role: ecsInstanceRole.name,
                policyArn: "arn:aws:iam::aws:policy/service-role/AmazonEC2ContainerServiceforEC2Role",
            }, { parent: this });

            new aws.iam.RolePolicyAttachment("ecs_instance_ssm-0", {
                role: ecsInstanceRole.name,
                policyArn: "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
            }, { parent: this });

            const ecsInstanceProfile = new aws.iam.InstanceProfile("ecs-0", {
                name: `${namePrefix}-ecs-instance-profile`,
                role: ecsInstanceRole.name,
            }, { parent: this });

            ecsInstanceProfileArn = ecsInstanceProfile.arn;
        }

        // ── Ingress: create ALB or use external ──────────────────────────────
        // When ingressInputs is provided, skip IngressComponent (no ALB created here).
        // Instead, create only the target group and listener rule for this service,
        // pointing at the shared ALB supplied by the foundation stack.

        let resolvedAlbArn: pulumi.Output<string>;
        let resolvedAlbDnsName: pulumi.Output<string>;
        let resolvedAlbArnSuffix: pulumi.Output<string>;
        let resolvedTargetGroupArn: pulumi.Output<string>;
        let resolvedListenerResources: pulumi.Resource[];
        let resolvedHttpsListenerArn: pulumi.Output<string> | undefined;

        if (args.ingressInputs) {
            // ── External ALB path ────────────────────────────────────────────

            const appTargetGroup = new aws.lb.TargetGroup("app-tg", {
                name: `${namePrefix}-tg`,
                port: args.containerPort,
                protocol: "HTTP",
                targetType: "ip",
                vpcId: args.network.vpcId,
                deregistrationDelay: args.deregistrationDelay ?? 30,
                healthCheck: {
                    enabled: true,
                    path: args.healthCheckPath,
                    healthyThreshold: 2,
                    unhealthyThreshold: 3,
                    timeout: 5,
                    interval: 10,
                    matcher: "200-399",
                },
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-tg` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            // Attach this service's ACM cert to the shared listener.
            if (args.acmCertificateArn) {
                new aws.lb.ListenerCertificate("app-cert", {
                    listenerArn: args.ingressInputs.httpsListenerArn,
                    certificateArn: args.acmCertificateArn,
                }, { parent: this });
            }

            // Register a host-header listener rule for this service's domain.
            const listenerRule = new aws.lb.ListenerRule("app-rule", {
                listenerArn: args.ingressInputs.httpsListenerArn,
                conditions: [{ hostHeader: { values: [args.domainName!] } }],
                actions: [{ type: "forward", targetGroupArn: appTargetGroup.arn }],
            }, { parent: this });

            resolvedAlbArn = pulumi.output(args.ingressInputs.albArn);
            resolvedAlbDnsName = pulumi.output(args.ingressInputs.albDnsName);
            resolvedAlbArnSuffix = pulumi.output(args.ingressInputs.albArnSuffix);
            resolvedTargetGroupArn = appTargetGroup.arn;
            resolvedListenerResources = [listenerRule];
            resolvedHttpsListenerArn = pulumi.output(args.ingressInputs.httpsListenerArn);
        } else {
            // ── Internal ALB path (default, backward-compatible) ─────────────

            const ingress = new IngressComponent("ingress", ctx, {
                network: {
                    vpcId: args.network.vpcId,
                    publicSubnetIds: args.network.publicSubnetIds,
                    sgAlbId: args.network.sgAlbId,
                },
                containerPort: args.containerPort,
                healthCheckPath: args.healthCheckPath,
                albEnableDeletionProtection: args.albEnableDeletionProtection,
                enableWaf: args.enableWaf,
                wafRateLimit: args.wafRateLimit,
                acmCertificateArn: args.acmCertificateArn,
                deregistrationDelay: args.deregistrationDelay,
            }, { parent: this });

            resolvedAlbArn = ingress.albArn;
            resolvedAlbDnsName = ingress.albDnsName;
            resolvedAlbArnSuffix = ingress.albArnSuffix;
            // IngressComponent always creates a TG when using the internal path (createDefaultTargetGroup: true default).
            resolvedTargetGroupArn = ingress.targetGroupArn!;
            resolvedListenerResources = ingress.listenerResources;
            resolvedHttpsListenerArn = args.acmCertificateArn !== undefined
                ? ingress.listenerArns[1]
                : undefined;
        }

        // ── ECS Service ───────────────────────────────────────────────────────

        const ecsService = new EcsServiceComponent("ecs-service", ctx, {
            network: {
                privateSubnetIds: args.network.privateSubnetIds,
                sgEcsTasksId: args.network.sgEcsTasksId,
            },
            cognitoSecretArn: args.cognito?.cognitoSecretArn,
            database: args.database ? {
                appDatabaseArn: args.database.appDatabaseArn,
                redshiftWorkgroupName: args.database.redshiftWorkgroupName,
                redshiftEndpoint: args.database.redshiftEndpoint,
                redshiftPort: args.database.redshiftPort,
                redshiftDatabaseName: args.database.redshiftDatabaseName,
                redshiftDbUser: args.database.redshiftDbUser,
                redshiftReportingSchema: args.database.redshiftReportingSchema,
                redshiftSmokeTestView: args.database.redshiftSmokeTestView,
                appDbUsername: args.database.appDbUsername,
                migrateDbUsername: args.database.migrateDbUsername,
                dbUseIamAuth: args.database.dbUseIamAuth,
            } : undefined,
            executionRoleArn: ecsTaskExecution.arn,
            taskRoleArn: ecsTask.arn,
            migrateTaskRoleArn: ecsTaskMigrate.arn,
            serviceName: args.serviceName,
            ecsLaunchType: args.ecsLaunchType,
            ecsClusterName: args.ecsClusterName,
            clusterArn: args.clusterArn,
            clusterName: args.clusterName,
            capacityProviderName: args.capacityProviderName,
            enableContainerInsights: args.enableContainerInsights,
            taskCpu: args.taskCpu,
            taskMemory: args.taskMemory,
            containerPort: args.containerPort,
            containerName: args.containerName,
            healthCheckPath: args.healthCheckPath,
            appEnvironment: args.appEnvironment,
            assignPublicIp: args.assignPublicIp,
            ecsServiceDesiredCount: args.ecsServiceDesiredCount,
            ecsServiceMinCapacity: args.ecsServiceMinCapacity,
            ecsServiceMaxCapacity: args.ecsServiceMaxCapacity,
            cpuTargetValue: args.cpuTargetValue,
            memoryTargetValue: args.memoryTargetValue,
            waitForSteadyState: args.waitForSteadyState,
            ec2InstanceType: args.ec2InstanceType,
            ec2MarketType: args.ec2MarketType,
            ec2DesiredCapacity: args.ec2DesiredCapacity,
            ec2MinSize: args.ec2MinSize,
            ec2MaxSize: args.ec2MaxSize,
            ecsOptimizedAmiSsmParameter: args.ecsOptimizedAmiSsmParameter,
            ecsInstanceRootVolumeSize: args.ecsInstanceRootVolumeSize,
            sshKeyName: args.sshKeyName,
            capacityProviderTargetCapacity: args.capacityProviderTargetCapacity,
            capacityProviderManagedTerminationProtection: args.capacityProviderManagedTerminationProtection,
            sgEcsInstancesId: args.network.sgEcsInstancesId,
            ecsInstanceProfileArn: ecsInstanceProfileArn,
            cloudwatchLogRetentionInDays: args.cloudwatchLogRetentionInDays,
            ecrRepositoryName: args.ecrRepositoryName,
            ecrForceDelete: args.ecrForceDelete,
            allowSeeding: args.allowSeeding,
            serviceConnectNamespaceArn: args.serviceConnectNamespaceArn,
            serviceConnectServiceName: args.serviceConnectNamespaceArn ? "api" : undefined,
            targetGroupArn: resolvedTargetGroupArn,
            albListenerDependencies: resolvedListenerResources,
        }, { parent: this });

        // ── Observability ─────────────────────────────────────────────────────

        const alarmActions = args.alarmTopicArn ? [args.alarmTopicArn] : [];

        new ObservabilityComponent("observability", ctx, {
            ecsClusterName: ecsService.clusterName,
            ecsServiceName: ecsService.ecsServiceName,
            albArnSuffix: resolvedAlbArnSuffix,
            alarmActions,
        }, { parent: this });

        // ── DNS (optional — only when Cloudflare is configured) ───────────────

        const hasCloudflare = !!args.domainName && !!args.cloudflareZoneId &&
            args.cloudflareZoneId !== "" &&
            !!args.cloudflareApiToken &&
            args.cloudflareApiToken !== "TODO: var.cloudflare_api_token";

        if (hasCloudflare && args.domainName && args.cloudflareZoneId) {
            new DnsComponent("dns", ctx, {
                domainName: args.domainName,
                albDnsName: resolvedAlbDnsName,
                cloudflareZoneId: args.cloudflareZoneId,
                cloudflareProxied: args.cloudflareProxied ?? false,
            }, { parent: this });
        }

        // ── Expose outputs ────────────────────────────────────────────────────

        this.albArn = resolvedAlbArn;
        this.albDnsName = resolvedAlbDnsName;
        this.httpsListenerArn = resolvedHttpsListenerArn;
        this.appUrl = resolvedAlbDnsName.apply(dnsName =>
            args.domainName ? `https://${args.domainName}` : `http://${dnsName}`
        );
        this.ecsClusterName = ecsService.clusterName;
        this.ecsServiceName = ecsService.ecsServiceName;
        this.ecrRepositoryUrl = ecsService.ecrRepositoryUrl;
        this.containerImage = ecsService.containerImage;
        this.ecsLogGroupName = ecsService.ecsLogGroupName;
        this.appTaskDefinitionFamily = ecsService.appTaskDefinitionFamily;
        this.migrationTaskDefinitionFamily = ecsService.migrationTaskDefinitionFamily;
        this.seedTaskDefinitionFamily = ecsService.seedTaskDefinitionFamily;
        this.appContainerName = ecsService.appContainerName;
        this.ecsTasksSecurityGroupId = args.network.sgEcsTasksId;

        this.registerOutputs({
            albArn: this.albArn,
            albDnsName: this.albDnsName,
            httpsListenerArn: this.httpsListenerArn,
            appUrl: this.appUrl,
            ecsClusterName: this.ecsClusterName,
            ecsServiceName: this.ecsServiceName,
            ecrRepositoryUrl: this.ecrRepositoryUrl,
            containerImage: this.containerImage,
            ecsLogGroupName: this.ecsLogGroupName,
            appTaskDefinitionFamily: this.appTaskDefinitionFamily,
            migrationTaskDefinitionFamily: this.migrationTaskDefinitionFamily,
            seedTaskDefinitionFamily: this.seedTaskDefinitionFamily,
            appContainerName: this.appContainerName,
            ecsTasksSecurityGroupId: this.ecsTasksSecurityGroupId,
        });
    }
}
