import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import * as dockerBuild from "@pulumi/docker-build";
import { execSync } from "child_process";
import { StackContext } from "../context";

export interface EcsServiceNetworkInputs {
    privateSubnetIds: pulumi.Input<string>[];
    sgEcsTasksId: pulumi.Input<string>;
}

export interface EcsServiceDatabaseInputs {
    appDatabaseArn: pulumi.Input<string>;
    redshiftWorkgroupName?: pulumi.Input<string | undefined>;
    redshiftEndpoint?: pulumi.Input<string | undefined>;
    redshiftPort?: pulumi.Input<number | undefined>;
    redshiftDatabaseName?: pulumi.Input<string | undefined>;
    redshiftDbUser?: pulumi.Input<string | undefined>;
    redshiftReportingSchema?: pulumi.Input<string | undefined>;
    redshiftSmokeTestView?: pulumi.Input<string | undefined>;
    appDbUsername: string;
    migrateDbUsername: string;
    dbUseIamAuth: boolean;
}

export interface EcsServiceArgs {
    network: EcsServiceNetworkInputs;
    database?: EcsServiceDatabaseInputs;
    cognitoSecretArn?: pulumi.Input<string>;
    // IAM — passed in from Application composite
    executionRoleArn: pulumi.Input<string>;
    taskRoleArn: pulumi.Input<string>;
    migrateTaskRoleArn: pulumi.Input<string>;
    // ECS config
    serviceName: string;
    ecsLaunchType: string;
    // Cluster creation: used when clusterArn is not provided.
    ecsClusterName?: string;
    // External cluster: when clusterArn is set, skip cluster + capacity-provider creation.
    clusterArn?: pulumi.Input<string>;
    clusterName?: pulumi.Input<string>;                   // name of the existing cluster (required when clusterArn set)
    capacityProviderName?: pulumi.Input<string | undefined>; // for EC2 when using external cluster
    enableContainerInsights: boolean;
    taskCpu: number;
    taskMemory: number;
    containerPort: number;
    containerName: string;
    healthCheckPath: string;
    appEnvironment: Record<string, string>;
    assignPublicIp: boolean;
    ecsServiceDesiredCount: number;
    ecsServiceMinCapacity: number;
    ecsServiceMaxCapacity: number;
    cpuTargetValue: number;
    memoryTargetValue: number;
    waitForSteadyState: boolean;
    // EC2-specific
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
    sgEcsInstancesId?: pulumi.Input<string | undefined>;
    ecsInstanceProfileArn?: pulumi.Input<string>;
    // Logging
    cloudwatchLogRetentionInDays: number;
    // ECR
    ecrRepositoryName?: string;
    ecrForceDelete?: boolean;
    // Seeding
    allowSeeding: boolean;
    // Service Connect (optional) — when set, registers this service in the namespace.
    // serviceConnectServiceName is the DNS alias clients use (e.g. "api").
    serviceConnectNamespaceArn?: pulumi.Input<string>;
    serviceConnectServiceName?: string;
    // ALB integration
    targetGroupArn: pulumi.Input<string>;
    albListenerDependencies: pulumi.Resource[];  // actual listener resources for dependsOn
}

export class EcsServiceComponent extends pulumi.ComponentResource {
    public readonly clusterName: pulumi.Output<string>;
    public readonly clusterArn: pulumi.Output<string>;
    public readonly ecsServiceName: pulumi.Output<string>;
    public readonly ecsLogGroupName: pulumi.Output<string>;
    public readonly ecrRepositoryUrl: pulumi.Output<string>;
    public readonly containerImage: pulumi.Output<string>;
    public readonly appTaskDefinitionFamily: pulumi.Output<string>;
    public readonly migrationTaskDefinitionFamily: pulumi.Output<string>;
    public readonly seedTaskDefinitionFamily: pulumi.Output<string> | undefined;
    public readonly appContainerName: string;

    constructor(name: string, ctx: StackContext, args: EcsServiceArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:EcsServiceComponent", name, {}, opts);

        const { namePrefix, commonTags, awsRegion, environment } = ctx;
        const useEc2 = args.ecsLaunchType.toUpperCase() === "EC2";
        const useFargate = args.ecsLaunchType.toUpperCase() === "FARGATE";

        // ── ECR Repository ────────────────────────────────────────────────────

        const ecrRepoName = args.ecrRepositoryName ?? ctx.projectName;

        const appRepository = new aws.ecr.Repository("app", {
            name: ecrRepoName,
            imageTagMutability: "IMMUTABLE",
            forceDelete: args.ecrForceDelete ?? true,
            imageScanningConfiguration: { scanOnPush: true },
            encryptionConfigurations: [{ encryptionType: "AES256" }],
            tags: std.mergeOutput({
                input: [commonTags, { name: ecrRepoName }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        new aws.ecr.LifecyclePolicy("app", {
            repository: appRepository.name,
            policy: JSON.stringify({
                rules: [{
                    rulePriority: 1,
                    description: "Keep the most recent 30 images.",
                    selection: { tagStatus: "any", countType: "imageCountMoreThan", countNumber: 30 },
                    action: { type: "expire" },
                }],
            }),
        }, { parent: this });

        // ── Docker Image Build & Push ─────────────────────────────────────────

        const ecrAuth = aws.ecr.getAuthorizationTokenOutput({
            registryId: appRepository.registryId,
        });

        // Tag format: <short-tree-sha>-<unix-timestamp>
        //
        // The tree SHA prefix comes from the git tree of backend/ at HEAD — it
        // only changes when committed backend source changes, so the prefix is
        // useful for traceability (you can match a running image back to a commit).
        //
        // The timestamp suffix makes every `pulumi up` produce a unique ECR tag,
        // which avoids the immutable-tag collision that occurs when Pulumi's
        // contextHash drifts (e.g. from gitignored build artefacts) while the
        // git tree SHA stays the same. Docker layer caching still applies because
        // layers are content-addressed independently of the tag.
        const treeSha = execSync("git rev-parse HEAD:backend").toString().trim();
        const imageTag = `${treeSha.substring(0, 12)}-${Math.floor(Date.now() / 1000)}`;

        const appImage = new dockerBuild.Image("app", {
            tags: [pulumi.interpolate`${appRepository.repositoryUrl}:${imageTag}`],
            context: { location: "../../backend" },
            dockerfile: { location: "../../backend/Dockerfile" },
            platforms: [dockerBuild.Platform.Linux_amd64],
            push: true,
            buildArgs: { BUILD_SHA: imageTag.substring(0, 8) },
            registries: [{
                address: appRepository.repositoryUrl,
                username: ecrAuth.userName,
                password: ecrAuth.password,
            }],
        }, { parent: this });

        // ── CloudWatch Log Group ──────────────────────────────────────────────

        const appLogGroup = new aws.cloudwatch.LogGroup("app", {
            name: `/ecs/${namePrefix}`,
            retentionInDays: args.cloudwatchLogRetentionInDays,
            tags: commonTags,
        }, { parent: this });

        // ── ECS Cluster ───────────────────────────────────────────────────────
        // When clusterArn is provided, skip cluster + capacity-provider creation
        // and use the externally-managed cluster (e.g. from foundation stack).

        let resolvedClusterArn: pulumi.Output<string>;
        let resolvedClusterName: pulumi.Output<string>;
        let capacityProviderName: pulumi.Output<string> | undefined;
        const clusterCapacityProviderDependencies: pulumi.Resource[] = [];

        if (args.clusterArn) {
            // External cluster supplied — no cluster resource created here.
            resolvedClusterArn = pulumi.output(args.clusterArn);
            resolvedClusterName = pulumi.output(args.clusterName!);
            if (args.capacityProviderName !== undefined) {
                capacityProviderName = pulumi.output(args.capacityProviderName).apply(v => v ?? undefined) as pulumi.Output<string>;
            }
        } else {
            // Create the cluster (backward-compatible default path).
            const newClusterName = args.ecsClusterName ?? `${namePrefix}-cluster`;

            const appCluster = new aws.ecs.Cluster("app", {
                name: newClusterName,
                settings: [{ name: "containerInsights", value: args.enableContainerInsights ? "enabled" : "disabled" }],
                tags: std.mergeOutput({
                    input: [commonTags, { name: newClusterName }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            resolvedClusterArn = appCluster.arn;
            resolvedClusterName = appCluster.name;

            // ── EC2 Capacity Providers (only when ecsLaunchType is EC2) ─────────

            if (useEc2) {
                const ecsAmi = aws.ssm.getParameterOutput({
                    name: args.ecsOptimizedAmiSsmParameter ?? "/aws/service/ecs/optimized-ami/amazon-linux-2023/recommended/image_id",
                });

                const launchTemplate = new aws.ec2.LaunchTemplate("ecs-0", {
                    namePrefix: `${namePrefix}-ecs-`,
                    imageId: ecsAmi.value,
                    instanceType: args.ec2InstanceType ?? "t3.small",
                    keyName: args.sshKeyName,
                    iamInstanceProfile: { arn: args.ecsInstanceProfileArn },
                    vpcSecurityGroupIds: args.sgEcsInstancesId
                        ? [pulumi.output(args.sgEcsInstancesId).apply(id => id ?? "") as pulumi.Output<string>]
                        : [],
                    blockDeviceMappings: [{
                        deviceName: "/dev/xvda",
                        ebs: {
                            deleteOnTermination: "true",
                            encrypted: "true",
                            volumeSize: args.ecsInstanceRootVolumeSize ?? 30,
                            volumeType: "gp3",
                        },
                    }],
                    metadataOptions: { httpEndpoint: "enabled", httpTokens: "required" },
                    userData: std.base64encodeOutput({
                        input: pulumi.interpolate`#!/bin/bash
echo ECS_CLUSTER=${appCluster.name} >> /etc/ecs/ecs.config
echo ECS_ENABLE_TASK_IAM_ROLE=true >> /etc/ecs/ecs.config
echo ECS_ENABLE_TASK_IAM_ROLE_NETWORK_HOST=true >> /etc/ecs/ecs.config
echo ECS_LOGLEVEL=info >> /etc/ecs/ecs.config
`,
                    }).apply(invoke => invoke.result),
                    tagSpecifications: [{
                        resourceType: "instance",
                        tags: std.mergeOutput({
                            input: [commonTags, { name: `${namePrefix}-ecs-instance` }],
                        }).apply(invoke => invoke.result),
                    }],
                    tags: commonTags,
                }, { parent: this });

                const asg = new aws.autoscaling.Group("ecs-0", {
                    name: `${namePrefix}-ecs-asg`,
                    desiredCapacity: args.ec2DesiredCapacity ?? 1,
                    minSize: args.ec2MinSize ?? 1,
                    maxSize: args.ec2MaxSize ?? 2,
                    vpcZoneIdentifiers: args.network.privateSubnetIds,
                    healthCheckType: "EC2",
                    mixedInstancesPolicy: {
                        instancesDistribution: {
                            onDemandBaseCapacity: 0,
                            onDemandPercentageAboveBaseCapacity: (args.ec2MarketType ?? "on-demand").toLowerCase() === "spot" ? 0 : 100,
                            spotAllocationStrategy: "price-capacity-optimized",
                        },
                        launchTemplate: {
                            launchTemplateSpecification: {
                                launchTemplateId: launchTemplate.id,
                                version: "$Latest",
                            },
                        },
                    },
                    tags: [
                        { key: "Name", value: `${namePrefix}-ecs-instance`, propagateAtLaunch: true },
                        { key: "AmazonECSManaged", value: "true", propagateAtLaunch: true },
                    ],
                }, { parent: this });

                const capacityProvider = new aws.ecs.CapacityProvider("app-0", {
                    name: `${namePrefix}-capacity-provider`,
                    autoScalingGroupProvider: {
                        autoScalingGroupArn: asg.arn,
                        managedTerminationProtection: (args.capacityProviderManagedTerminationProtection ?? "DISABLED").toUpperCase(),
                        managedScaling: {
                            status: "ENABLED",
                            targetCapacity: args.capacityProviderTargetCapacity ?? 100,
                            minimumScalingStepSize: 1,
                            maximumScalingStepSize: 10,
                        },
                    },
                    tags: commonTags,
                }, { parent: this });

                const clusterCp = new aws.ecs.ClusterCapacityProviders("app-0", {
                    clusterName: appCluster.name,
                    capacityProviders: [capacityProvider.name],
                    defaultCapacityProviderStrategies: [{ capacityProvider: capacityProvider.name, weight: 1 }],
                }, { parent: this });

                capacityProviderName = capacityProvider.name;
                clusterCapacityProviderDependencies.push(clusterCp);
            }
        }

        // ── Task Definitions ──────────────────────────────────────────────────

        const dbArn = args.database?.appDatabaseArn;
        const dbUseIamAuth = args.database?.dbUseIamAuth ?? false;
        const migrateDbUsername = args.database?.migrateDbUsername ?? "";
        const appSecrets = pulumi.all([
            pulumi.output(dbArn),
            pulumi.output(args.cognitoSecretArn),
        ]).apply(([resolvedDbArn, resolvedCognitoArn]) => [
            ...(resolvedDbArn
                ? (dbUseIamAuth ? [
                    { name: "DB_HOST", valueFrom: `${resolvedDbArn}:host::` },
                    { name: "DB_PORT", valueFrom: `${resolvedDbArn}:port::` },
                    { name: "DB_NAME", valueFrom: `${resolvedDbArn}:dbname::` },
                    { name: "DB_USER", valueFrom: `${resolvedDbArn}:username::` },
                ] : [{ name: "DATABASE_URL", valueFrom: `${resolvedDbArn}:database_url::` }])
                : []),
            ...(resolvedCognitoArn ? [
                { name: "COGNITO_USER_POOL_ID",  valueFrom: `${resolvedCognitoArn}:userPoolId::` },
                { name: "COGNITO_CLIENT_ID",     valueFrom: `${resolvedCognitoArn}:clientId::` },
                { name: "COGNITO_CLIENT_SECRET", valueFrom: `${resolvedCognitoArn}:clientSecret::` },
            ] : []),
        ]);

        // ── Redshift env vars — injected only when Redshift is configured ────────
        // When redshiftWorkgroupName is undefined/null the block is empty, so the
        // Python config never receives REDSHIFT_PORT="" (which would crash int parsing).
        const redshiftEnv = pulumi.all([
            pulumi.output(args.database?.redshiftWorkgroupName),
            pulumi.output(args.database?.redshiftEndpoint),
            pulumi.output(args.database?.redshiftPort),
            pulumi.output(args.database?.redshiftDatabaseName),
            pulumi.output(args.database?.redshiftDbUser),
            pulumi.output(args.database?.redshiftReportingSchema),
            pulumi.output(args.database?.redshiftSmokeTestView),
        ]).apply(([workgroupName, endpoint, port, dbName, dbUser, reportingSchema, smokeTestView]) => {
            if (!workgroupName) {
                // Redshift not deployed — emit nothing; Python uses field defaults.
                return {} as Record<string, string>;
            }
            return {
                REDSHIFT_IAM_AUTH: "true",
                REDSHIFT_HOST: endpoint ?? "",
                REDSHIFT_PORT: String(port ?? 5439),
                REDSHIFT_DB_NAME: dbName ?? "",
                REDSHIFT_DB_USER: dbUser ?? "",
                REDSHIFT_WORKGROUP_NAME: workgroupName,
                REDSHIFT_REPORTING_SCHEMA: reportingSchema ?? "reporting",
                REDSHIFT_SMOKE_TEST_VIEW: smokeTestView ?? "redshift_smoke_test",
            };
        });

        const appTaskDefinition = new aws.ecs.TaskDefinition("app", {
            family: `${namePrefix}-api-task`,
            networkMode: "awsvpc",
            requiresCompatibilities: [std.upperOutput({ input: args.ecsLaunchType }).apply(invoke => invoke.result)],
            cpu: String(args.taskCpu),
            memory: String(args.taskMemory),
            executionRoleArn: args.executionRoleArn,
            taskRoleArn: args.taskRoleArn,
            containerDefinitions: pulumi.jsonStringify([{
                name: args.containerName,
                image: appImage.ref,
                essential: true,
                portMappings: [{
                    containerPort: args.containerPort,
                    hostPort: args.containerPort,
                    protocol: "tcp",
                    ...(args.serviceConnectServiceName ? { name: args.serviceConnectServiceName } : {}),
                }],
                environment: std.mergeOutput({
                    input: [
                        args.appEnvironment,
                        {
                            PORT: String(args.containerPort),
                            AWS_REGION: awsRegion,
                            DB_IAM_AUTH: String(dbUseIamAuth),
                            ENVIRONMENT: environment,
                            // Injected at deploy time — not baked into the image.
                            // Changes on every pulumi up so /api/v1/info shows when this revision was deployed.
                            DEPLOY_TIME: new Date().toISOString(),
                        },
                        redshiftEnv,
                    ],
                }).apply(invoke => Object.entries(invoke.result).map(([key, value]) => ({ name: key, value: value }))),
                secrets: appSecrets,
                logConfiguration: {
                    logDriver: "awslogs",
                    options: {
                        "awslogs-group": appLogGroup.name,
                        "awslogs-region": awsRegion,
                        "awslogs-stream-prefix": "app",
                    },
                },
            }]),
            tags: commonTags,
        }, { parent: this });

        const migrateTaskDefinition = new aws.ecs.TaskDefinition("migrate", {
            family: `${namePrefix}-migrate-task`,
            networkMode: "awsvpc",
            requiresCompatibilities: ["FARGATE"],
            cpu: "256",
            memory: "512",
            executionRoleArn: args.executionRoleArn,
            taskRoleArn: args.migrateTaskRoleArn,
            containerDefinitions: pulumi.jsonStringify([{
                name: "migrate",
                image: appImage.ref,
                command: ["alembic", "upgrade", "head"],
                essential: true,
                environment: [
                    { name: "PYTHONUNBUFFERED", value: "1" },
                    { name: "DB_IAM_AUTH",      value: String(dbUseIamAuth) },
                    { name: "DB_USER",          value: migrateDbUsername },
                    { name: "AWS_REGION",       value: awsRegion },
                    { name: "ENVIRONMENT",      value: environment },
                ],
                secrets: dbArn ? (dbUseIamAuth ? [
                    { name: "DB_HOST", valueFrom: pulumi.interpolate`${dbArn}:host::` },
                    { name: "DB_PORT", valueFrom: pulumi.interpolate`${dbArn}:port::` },
                    { name: "DB_NAME", valueFrom: pulumi.interpolate`${dbArn}:dbname::` },
                ] : [
                    { name: "DATABASE_URL", valueFrom: pulumi.interpolate`${dbArn}:database_url::` },
                ]) : [],
                logConfiguration: {
                    logDriver: "awslogs",
                    options: {
                        "awslogs-group": appLogGroup.name,
                        "awslogs-region": awsRegion,
                        "awslogs-stream-prefix": "migrate",
                    },
                },
            }]),
            tags: commonTags,
        }, { parent: this });

        let seedTaskDefinition: aws.ecs.TaskDefinition | undefined;
        if (args.allowSeeding && dbArn) {
            seedTaskDefinition = new aws.ecs.TaskDefinition("seed", {
                family: `${namePrefix}-seed-task`,
                networkMode: "awsvpc",
                requiresCompatibilities: ["FARGATE"],
                cpu: "256",
                memory: "512",
                executionRoleArn: args.executionRoleArn,
                taskRoleArn: args.taskRoleArn,
                containerDefinitions: pulumi.jsonStringify([{
                    name: "seed",
                    image: appImage.ref,
                    // seed_demo_users: links Cognito users → Postgres (personas + tenants).
                    // Cognito users must already exist — created by seed-dev-users.sh
                    // before this task runs.
                    command: ["python", "-m", "app.seeds.seed_demo_users"],
                    essential: true,
                    environment: [
                        { name: "PYTHONUNBUFFERED", value: "1" },
                        { name: "DB_IAM_AUTH",      value: String(dbUseIamAuth) },
                        { name: "AWS_REGION",       value: awsRegion },
                        { name: "ENVIRONMENT",      value: environment },
                        { name: "DEVELOPER_NAME",   value: "demo" },
                    ],
                    secrets: [
                        ...(dbUseIamAuth ? [
                            { name: "DB_HOST", valueFrom: pulumi.interpolate`${dbArn}:host::` },
                            { name: "DB_PORT", valueFrom: pulumi.interpolate`${dbArn}:port::` },
                            { name: "DB_NAME", valueFrom: pulumi.interpolate`${dbArn}:dbname::` },
                            { name: "DB_USER", valueFrom: pulumi.interpolate`${dbArn}:username::` },
                        ] : [{ name: "DATABASE_URL", valueFrom: pulumi.interpolate`${dbArn}:database_url::` }]),
                        // COGNITO_USER_POOL_ID is needed to look up cognito_sub for each user.
                        ...(args.cognitoSecretArn ? [
                            { name: "COGNITO_USER_POOL_ID", valueFrom: pulumi.interpolate`${args.cognitoSecretArn}:userPoolId::` },
                        ] : []),
                    ],
                    logConfiguration: {
                        logDriver: "awslogs",
                        options: {
                            "awslogs-group": appLogGroup.name,
                            "awslogs-region": awsRegion,
                            "awslogs-stream-prefix": "seed",
                        },
                    },
                }]),
                tags: commonTags,
            }, { parent: this });
        }

        // ── ECS Service ───────────────────────────────────────────────────────

        const appService = new aws.ecs.Service("app", {
            capacityProviderStrategies: useEc2 && capacityProviderName
                ? [{ capacityProvider: capacityProviderName, weight: 1 }]
                : undefined,
            name: args.serviceName,
            cluster: resolvedClusterName,
            taskDefinition: appTaskDefinition.arn,
            desiredCount: args.ecsServiceDesiredCount,
            healthCheckGracePeriodSeconds: 15,
            waitForSteadyState: args.waitForSteadyState,
            enableExecuteCommand: true,
            launchType: useFargate ? "FARGATE" : undefined,
            forceNewDeployment: true,
            deploymentCircuitBreaker: { enable: true, rollback: true },
            networkConfiguration: {
                subnets: args.network.privateSubnetIds,
                securityGroups: [args.network.sgEcsTasksId],
                assignPublicIp: useFargate ? args.assignPublicIp : false,
            },
            loadBalancers: [{
                targetGroupArn: args.targetGroupArn,
                containerName: args.containerName,
                containerPort: args.containerPort,
            }],
            serviceConnectConfiguration: args.serviceConnectNamespaceArn ? {
                enabled: true,
                namespace: args.serviceConnectNamespaceArn,
                services: args.serviceConnectServiceName ? [{
                    portName: args.serviceConnectServiceName,
                    clientAlias: [{
                        dnsName: args.serviceConnectServiceName,
                        port: args.containerPort,
                    }],
                }] : undefined,
            } : undefined,
            tags: commonTags,
        }, {
            parent: this,
            dependsOn: [
                ...args.albListenerDependencies,
                ...clusterCapacityProviderDependencies,
            ],
        });

        // ── App Autoscaling ───────────────────────────────────────────────────

        const ecsScalingTarget = new aws.appautoscaling.Target("ecs_service", {
            maxCapacity: args.ecsServiceMaxCapacity,
            minCapacity: args.ecsServiceMinCapacity,
            resourceId: pulumi.interpolate`service/${resolvedClusterName}/${appService.name}`,
            scalableDimension: "ecs:service:DesiredCount",
            serviceNamespace: "ecs",
        }, { parent: this });

        new aws.appautoscaling.Policy("ecs_cpu", {
            name: `${namePrefix}-cpu-scaling`,
            policyType: "TargetTrackingScaling",
            resourceId: ecsScalingTarget.resourceId,
            scalableDimension: ecsScalingTarget.scalableDimension,
            serviceNamespace: ecsScalingTarget.serviceNamespace,
            targetTrackingScalingPolicyConfiguration: {
                predefinedMetricSpecification: { predefinedMetricType: "ECSServiceAverageCPUUtilization" },
                targetValue: args.cpuTargetValue,
            },
        }, { parent: this });

        new aws.appautoscaling.Policy("ecs_memory", {
            name: `${namePrefix}-memory-scaling`,
            policyType: "TargetTrackingScaling",
            resourceId: ecsScalingTarget.resourceId,
            scalableDimension: ecsScalingTarget.scalableDimension,
            serviceNamespace: ecsScalingTarget.serviceNamespace,
            targetTrackingScalingPolicyConfiguration: {
                predefinedMetricSpecification: { predefinedMetricType: "ECSServiceAverageMemoryUtilization" },
                targetValue: args.memoryTargetValue,
            },
        }, { parent: this });

        // ── Expose outputs ────────────────────────────────────────────────────

        this.clusterName = resolvedClusterName;
        this.clusterArn = resolvedClusterArn;
        this.ecsServiceName = appService.name;
        this.ecsLogGroupName = appLogGroup.name;
        this.ecrRepositoryUrl = appRepository.repositoryUrl;
        this.containerImage = appImage.ref;
        this.appTaskDefinitionFamily = appTaskDefinition.family;
        this.migrationTaskDefinitionFamily = migrateTaskDefinition.family;
        this.seedTaskDefinitionFamily = seedTaskDefinition?.family;
        this.appContainerName = args.containerName;

        this.registerOutputs({
            clusterName: this.clusterName,
            clusterArn: this.clusterArn,
            ecsServiceName: this.ecsServiceName,
            ecsLogGroupName: this.ecsLogGroupName,
            ecrRepositoryUrl: this.ecrRepositoryUrl,
            containerImage: this.containerImage,
            appTaskDefinitionFamily: this.appTaskDefinitionFamily,
            migrationTaskDefinitionFamily: this.migrationTaskDefinitionFamily,
            seedTaskDefinitionFamily: this.seedTaskDefinitionFamily,
            appContainerName: this.appContainerName,
        });
    }
}
