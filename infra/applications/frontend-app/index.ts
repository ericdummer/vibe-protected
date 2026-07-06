import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import * as dockerBuild from "@pulumi/docker-build";
import { execSync } from "child_process";
import { StackContext } from "../../components/context";
import { DnsComponent } from "../../components/dns";

export interface FrontendAppArgs {
    // App identity
    appName: string;
    domain: string;
    // Docker image
    dockerContextPath: string;
    dockerfilePath: string;
    // Shared infrastructure
    ecsClusterName: pulumi.Input<string>;
    httpsListenerArn: pulumi.Input<string>;
    albDnsName: pulumi.Input<string>;
    vpcId: pulumi.Input<string>;
    privateSubnetIds: pulumi.Input<string>[];
    sgAlbId: pulumi.Input<string>;
    sgVpcEndpointsId: pulumi.Input<string>;
    acmCertificateArn: pulumi.Input<string>;
    // ECS sizing
    taskCpu?: number;
    taskMemory?: number;
    desiredCount?: number;
    minCapacity?: number;
    maxCapacity?: number;
    cpuTargetValue?: number;
    memoryTargetValue?: number;
    // App config
    environment?: Record<string, pulumi.Input<string>>;
    secrets?: Array<{ name: string; valueFrom: pulumi.Input<string> }>;
    cloudwatchLogRetentionInDays?: number;
    ecrForceDelete?: boolean;
    // Service Connect (client-only — no services registered, just namespace membership).
    // When set, also provide sgEcsTasksId + serviceConnectBackendPort so the frontend
    // task SG can reach the backend task SG through the Envoy proxy.
    serviceConnectNamespaceArn?: pulumi.Input<string>;
    sgEcsTasksId?: pulumi.Input<string>;
    serviceConnectBackendPort?: number;
    // DNS
    cloudflareZoneId?: string;
    cloudflareApiToken?: string;
    cloudflareProxied?: boolean;
}

export class FrontendApplication extends pulumi.ComponentResource {
    public readonly ecrRepositoryUrl: pulumi.Output<string>;
    public readonly ecsServiceName: pulumi.Output<string>;
    public readonly ecsLogGroupName: pulumi.Output<string>;

    constructor(name: string, ctx: StackContext, args: FrontendAppArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:FrontendApplication", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;
        const appPrefix = `${namePrefix}-${args.appName}`;
        const n = args.appName; // short alias for logical name prefixing
        const containerPort = 3000;
        const cpu = args.taskCpu ?? 256;
        const memory = args.taskMemory ?? 512;

        // ── Dedicated task security group ────────────────────────────────────
        // The shared backend ECS tasks SG only opens port 8000. Frontend tasks
        // run on port 3000, so each FrontendApplication owns its own SG.
        // We also need a rule on the VPC endpoints SG so the task can reach
        // ECR (GetAuthorizationToken) and Secrets Manager via private endpoints.

        const taskSg = new aws.ec2.SecurityGroup(`${n}_task_sg`, {
            name: `${appPrefix}-task-sg`,
            vpcId: args.vpcId,
            ingress: [{
                protocol: "tcp",
                fromPort: containerPort,
                toPort: containerPort,
                securityGroups: [args.sgAlbId],
                description: `ALB to ${args.appName} ECS task (port ${containerPort})`,
            }],
            egress: [{
                protocol: "-1",
                fromPort: 0,
                toPort: 0,
                cidrBlocks: ["0.0.0.0/0"],
                description: "Allow all egress",
            }],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${appPrefix}-task-sg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        new aws.ec2.SecurityGroupRule(`${n}_vpc_endpoints_from_task`, {
            type: "ingress",
            fromPort: 443,
            toPort: 443,
            protocol: "tcp",
            sourceSecurityGroupId: taskSg.id,
            securityGroupId: args.sgVpcEndpointsId,
            description: `${args.appName} ECS task to VPC endpoints (ECR, Secrets Manager)`,
        }, { parent: this });

        if (args.serviceConnectNamespaceArn && args.sgEcsTasksId) {
            const backendPort = args.serviceConnectBackendPort ?? 8000;
            new aws.ec2.SecurityGroupRule(`${n}_service_connect_to_backend`, {
                type: "ingress",
                fromPort: backendPort,
                toPort: backendPort,
                protocol: "tcp",
                sourceSecurityGroupId: taskSg.id,
                securityGroupId: args.sgEcsTasksId,
                description: `${args.appName} Service Connect Envoy to backend ECS tasks`,
            }, { parent: this });
        }

        // ── Cross-component IAM ───────────────────────────────────────────────

        const ecsTaskAssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["ecs-tasks.amazonaws.com"] }],
            }],
        });

        const ecsTaskExecution = new aws.iam.Role(`${n}_ecs_task_execution`, {
            name: `${appPrefix}-ecs-task-execution`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        new aws.iam.RolePolicyAttachment(`${n}_ecs_task_execution_managed`, {
            role: ecsTaskExecution.name,
            policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
        }, { parent: this });

        if (args.secrets && args.secrets.length > 0) {
            // Strip ECS JSON-key-path suffixes (:key:stage:version) from valueFrom ARNs before
            // using them as IAM policy resources. A standard SM ARN has 7 colon-separated
            // segments; anything beyond is an ECS-specific key path that IAM doesn't recognize,
            // causing AccessDeniedException even though the base secret ARN is correct.
            const secretResourceArns = args.secrets.map(s =>
                pulumi.output(s.valueFrom).apply(v => {
                    const parts = v.split(":");
                    return parts.length > 7 ? parts.slice(0, 7).join(":") : v;
                })
            );

            new aws.iam.RolePolicy(`${n}_ecs_task_execution_secrets`, {
                name: `${appPrefix}-ecs-task-secrets`,
                role: ecsTaskExecution.id,
                policy: pulumi.jsonStringify({
                    Version: "2012-10-17",
                    Statement: [{
                        Effect: "Allow",
                        Action: ["secretsmanager:GetSecretValue", "kms:Decrypt"],
                        Resource: secretResourceArns,
                    }],
                }),
            }, { parent: this });
        }

        const ecsTask = new aws.iam.Role(`${n}_ecs_task`, {
            name: `${appPrefix}-ecs-task`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        // ── ECR Repository ────────────────────────────────────────────────────

        const ecrRepo = new aws.ecr.Repository(`${n}_ecr`, {
            name: appPrefix,
            imageTagMutability: "IMMUTABLE",
            forceDelete: args.ecrForceDelete ?? true,
            imageScanningConfiguration: { scanOnPush: true },
            encryptionConfigurations: [{ encryptionType: "AES256" }],
            tags: std.mergeOutput({
                input: [commonTags, { name: appPrefix }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        new aws.ecr.LifecyclePolicy(`${n}_ecr_lifecycle`, {
            repository: ecrRepo.name,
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
            registryId: ecrRepo.registryId,
        });

        // Tag format: <short-tree-sha>-<unix-timestamp>
        //
        // The tree SHA prefix comes from the git tree of frontend/ at HEAD — it
        // only changes when committed frontend source changes, so the prefix is
        // useful for traceability (you can match a running image back to a commit).
        //
        // The timestamp suffix makes every `pulumi up` produce a unique ECR tag,
        // which avoids the immutable-tag collision that occurs when Pulumi's
        // contextHash drifts (e.g. from gitignored build artefacts) while the
        // git tree SHA stays the same. Docker layer caching still applies because
        // layers are content-addressed independently of the tag.
        const treeSha = execSync("git rev-parse HEAD:frontend").toString().trim();
        const imageTag = `${treeSha.substring(0, 12)}-${Math.floor(Date.now() / 1000)}`;

        const appImage = new dockerBuild.Image(`${n}_image`, {
            tags: [pulumi.interpolate`${ecrRepo.repositoryUrl}:${imageTag}`],
            context: { location: args.dockerContextPath },
            dockerfile: { location: args.dockerfilePath },
            platforms: [dockerBuild.Platform.Linux_amd64],
            push: true,
            registries: [{
                address: ecrRepo.repositoryUrl,
                username: ecrAuth.userName,
                password: ecrAuth.password,
            }],
        }, { parent: this });

        // ── CloudWatch Log Group ──────────────────────────────────────────────

        const logGroup = new aws.cloudwatch.LogGroup(`${n}_log_group`, {
            name: `/ecs/${appPrefix}`,
            retentionInDays: args.cloudwatchLogRetentionInDays ?? 30,
            tags: commonTags,
        }, { parent: this });

        // ── ALB Target Group & Listener Rule ──────────────────────────────────

        const targetGroup = new aws.lb.TargetGroup(`${n}_tg`, {
            name: `${appPrefix}-tg`,
            port: containerPort,
            protocol: "HTTP",
            targetType: "ip",
            vpcId: args.vpcId,
            // 30 s keeps rolling deployments snappy and avoids the AWS-default
            // 300 s drain that makes ECS service deletion feel stuck.
            deregistrationDelay: 30,
            healthCheck: {
                enabled: true,
                path: "/api/health",
                healthyThreshold: 2,
                unhealthyThreshold: 3,
                timeout: 5,
                interval: 30,
                matcher: "200",
            },
            tags: std.mergeOutput({
                input: [commonTags, { name: `${appPrefix}-tg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        new aws.lb.ListenerCertificate(`${n}_listener_cert`, {
            listenerArn: args.httpsListenerArn,
            certificateArn: args.acmCertificateArn,
        }, { parent: this });

        const listenerRule = new aws.lb.ListenerRule(`${n}_listener_rule`, {
            listenerArn: args.httpsListenerArn,
            conditions: [{
                hostHeader: { values: [args.domain] },
            }],
            actions: [{
                type: "forward",
                targetGroupArn: targetGroup.arn,
            }],
        }, { parent: this });

        // ── ECS Task Definition ───────────────────────────────────────────────

        const envVars = args.environment
            ? Object.entries(args.environment).map(([k, value]) => ({ name: k, value }))
            : [];

        const taskDef = new aws.ecs.TaskDefinition(`${n}_task_def`, {
            family: `${appPrefix}-task`,
            networkMode: "awsvpc",
            requiresCompatibilities: ["FARGATE"],
            cpu: String(cpu),
            memory: String(memory),
            executionRoleArn: ecsTaskExecution.arn,
            taskRoleArn: ecsTask.arn,
            containerDefinitions: pulumi.jsonStringify([{
                name: args.appName,
                image: appImage.ref,
                essential: true,
                portMappings: [{ containerPort, hostPort: containerPort, protocol: "tcp" }],
                environment: [
                    { name: "PORT", value: String(containerPort) },
                    { name: "AWS_REGION", value: awsRegion },
                    ...envVars,
                ],
                secrets: args.secrets ?? [],
                logConfiguration: {
                    logDriver: "awslogs",
                    options: {
                        "awslogs-group": logGroup.name,
                        "awslogs-region": awsRegion,
                        "awslogs-stream-prefix": args.appName,
                    },
                },
            }]),
            tags: commonTags,
        }, { parent: this });

        // ── ECS Service (uses existing cluster) ───────────────────────────────

        const ecsService = new aws.ecs.Service(`${n}_service`, {
            name: `${appPrefix}-service`,
            cluster: args.ecsClusterName,
            taskDefinition: taskDef.arn,
            desiredCount: args.desiredCount ?? 1,
            launchType: "FARGATE",
            healthCheckGracePeriodSeconds: 60,
            enableExecuteCommand: true,
            forceNewDeployment: true,
            deploymentCircuitBreaker: { enable: true, rollback: true },
            networkConfiguration: {
                subnets: args.privateSubnetIds,
                securityGroups: [taskSg.id],
                assignPublicIp: false,
            },
            loadBalancers: [{
                targetGroupArn: targetGroup.arn,
                containerName: args.appName,
                containerPort,
            }],
            serviceConnectConfiguration: args.serviceConnectNamespaceArn ? {
                enabled: true,
                namespace: args.serviceConnectNamespaceArn,
            } : undefined,
            tags: commonTags,
        }, {
            parent: this,
            dependsOn: [listenerRule],
        });

        // ── App Autoscaling ───────────────────────────────────────────────────

        const scalingTarget = new aws.appautoscaling.Target(`${n}_scaling_target`, {
            maxCapacity: args.maxCapacity ?? 4,
            minCapacity: args.minCapacity ?? 1,
            resourceId: pulumi.interpolate`service/${args.ecsClusterName}/${ecsService.name}`,
            scalableDimension: "ecs:service:DesiredCount",
            serviceNamespace: "ecs",
        }, { parent: this });

        new aws.appautoscaling.Policy(`${n}_scaling_cpu`, {
            name: `${appPrefix}-cpu-scaling`,
            policyType: "TargetTrackingScaling",
            resourceId: scalingTarget.resourceId,
            scalableDimension: scalingTarget.scalableDimension,
            serviceNamespace: scalingTarget.serviceNamespace,
            targetTrackingScalingPolicyConfiguration: {
                predefinedMetricSpecification: { predefinedMetricType: "ECSServiceAverageCPUUtilization" },
                targetValue: args.cpuTargetValue ?? 60,
            },
        }, { parent: this });

        new aws.appautoscaling.Policy(`${n}_scaling_memory`, {
            name: `${appPrefix}-memory-scaling`,
            policyType: "TargetTrackingScaling",
            resourceId: scalingTarget.resourceId,
            scalableDimension: scalingTarget.scalableDimension,
            serviceNamespace: scalingTarget.serviceNamespace,
            targetTrackingScalingPolicyConfiguration: {
                predefinedMetricSpecification: { predefinedMetricType: "ECSServiceAverageMemoryUtilization" },
                targetValue: args.memoryTargetValue ?? 70,
            },
        }, { parent: this });

        // ── DNS ───────────────────────────────────────────────────────────────

        const hasCloudflare = !!args.cloudflareZoneId && !!args.cloudflareApiToken &&
            args.cloudflareApiToken !== "TODO: var.cloudflare_api_token";

        if (hasCloudflare && args.cloudflareZoneId) {
            new DnsComponent(`${n}_dns`, ctx, {
                domainName: args.domain,
                albDnsName: args.albDnsName,
                cloudflareZoneId: args.cloudflareZoneId,
                cloudflareProxied: args.cloudflareProxied ?? true,
                comment: pulumi.interpolate`${args.appName} frontend (ECS Fargate)`,
            }, { parent: this });
        }

        // ── Expose outputs ────────────────────────────────────────────────────

        this.ecrRepositoryUrl = ecrRepo.repositoryUrl;
        this.ecsServiceName = ecsService.name;
        this.ecsLogGroupName = logGroup.name;

        this.registerOutputs({
            ecrRepositoryUrl: this.ecrRepositoryUrl,
            ecsServiceName: this.ecsServiceName,
            ecsLogGroupName: this.ecsLogGroupName,
        });
    }
}
