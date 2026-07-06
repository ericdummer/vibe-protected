import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import { StackContext } from "../../components/context";
import { EcsServiceComponent } from "../../components/ecs-service";
import { ObservabilityComponent } from "../../components/observability";
import { DnsComponent } from "../../components/dns";

export interface ChatbotArgs {
    network: {
        vpcId: pulumi.Input<string>;
        privateSubnetIds: pulumi.Input<string>[];
        chatSgId: pulumi.Input<string>;
    };
    // External shared ALB — always required (chatbot never creates its own ALB)
    ingressInputs: {
        albArn: pulumi.Input<string>;
        albDnsName: pulumi.Input<string>;
        httpsListenerArn: pulumi.Input<string>;
        albArnSuffix: pulumi.Input<string>;
    };
    // ECS cluster (shared foundation cluster)
    clusterArn: pulumi.Input<string>;
    clusterName: pulumi.Input<string>;
    serviceConnectNamespaceArn: pulumi.Input<string>;
    // App config
    containerPort: number;
    healthCheckPath: string;
    appEnvironment: Record<string, string>;
    taskCpu: number;
    taskMemory: number;
    cloudwatchLogRetentionInDays: number;
    ecrRepositoryName?: string;
    ecrForceDelete?: boolean;
    // IAM — least-privilege scoping for signing key and Bedrock
    chatTokenSigningKeySecretArn: pulumi.Input<string>;
    bedrockKbId: pulumi.Input<string>;
    // DNS
    domainName?: string;
    cloudflareZoneId?: string;
    cloudflareApiToken?: string;
    cloudflareProxied?: boolean;
    acmCertificateArn?: pulumi.Input<string>;
    alarmTopicArn?: pulumi.Input<string>;
}

export class ChatbotApplication extends pulumi.ComponentResource {
    public readonly ecsServiceName: pulumi.Output<string>;
    public readonly ecrRepositoryUrl: pulumi.Output<string>;
    public readonly ecsLogGroupName: pulumi.Output<string>;

    constructor(name: string, ctx: StackContext, args: ChatbotArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:ChatbotApplication", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;

        const ecsTaskAssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["ecs-tasks.amazonaws.com"] }],
            }],
        });

        // ── ECS Task Execution Role ───────────────────────────────────────────
        // Lets ECS pull the image and inject the signing key secret at start-up.

        const execRole = new aws.iam.Role("exec", {
            name: `${namePrefix}-chatbot-exec`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        new aws.iam.RolePolicyAttachment("exec-managed", {
            role: execRole.name,
            policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
        }, { parent: this });

        new aws.iam.RolePolicy("exec-secrets", {
            name: `${namePrefix}-chatbot-exec-secrets`,
            role: execRole.id,
            policy: pulumi.jsonStringify({
                Version: "2012-10-17",
                Statement: [{
                    Effect: "Allow",
                    Action: ["secretsmanager:GetSecretValue", "kms:Decrypt"],
                    Resource: [args.chatTokenSigningKeySecretArn],
                }],
            }),
        }, { parent: this });

        // ── ECS Task Role ─────────────────────────────────────────────────────
        // Runtime permissions: Bedrock KB retrieval + signing key reads.

        const taskRole = new aws.iam.Role("task", {
            name: `${namePrefix}-chatbot-task`,
            assumeRolePolicy: ecsTaskAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        new aws.iam.RolePolicy("task-bedrock", {
            name: `${namePrefix}-chatbot-task-bedrock`,
            role: taskRole.id,
            policy: pulumi.jsonStringify({
                Version: "2012-10-17",
                Statement: [
                    {
                        Effect: "Allow",
                        Action: [
                            "bedrock-agent-runtime:RetrieveAndGenerate",
                            "bedrock-agent-runtime:Retrieve",
                        ],
                        Resource: "*",
                    },
                    {
                        Effect: "Allow",
                        Action: "secretsmanager:GetSecretValue",
                        Resource: args.chatTokenSigningKeySecretArn,
                    },
                ],
            }),
        }, { parent: this });

        // ── ALB: target group + listener rule ─────────────────────────────────

        const appTargetGroup = new aws.lb.TargetGroup("app-tg", {
            name: `${namePrefix}-chatbot-tg`,
            port: args.containerPort,
            protocol: "HTTP",
            targetType: "ip",
            vpcId: args.network.vpcId,
            deregistrationDelay: 30,
            healthCheck: {
                enabled: true,
                path: args.healthCheckPath,
                healthyThreshold: 2,
                unhealthyThreshold: 3,
                timeout: 5,
                interval: 30,
                matcher: "200-399",
            },
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-chatbot-tg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        if (args.acmCertificateArn) {
            new aws.lb.ListenerCertificate("app-cert", {
                listenerArn: args.ingressInputs.httpsListenerArn,
                certificateArn: args.acmCertificateArn,
            }, { parent: this });
        }

        const listenerRule = new aws.lb.ListenerRule("app-rule", {
            listenerArn: args.ingressInputs.httpsListenerArn,
            conditions: [{ hostHeader: { values: [args.domainName!] } }],
            actions: [{ type: "forward", targetGroupArn: appTargetGroup.arn }],
        }, { parent: this });

        // ── ECS Service ───────────────────────────────────────────────────────
        // desiredCount/min/max locked at 1 — nonce store is JVM-local.
        // DO NOT increase until ElastiCache nonce store is implemented (v1.1).

        const ecsService = new EcsServiceComponent("ecs-service", ctx, {
            network: {
                privateSubnetIds: args.network.privateSubnetIds,
                sgEcsTasksId: args.network.chatSgId,
            },
            executionRoleArn: execRole.arn,
            taskRoleArn: taskRole.arn,
            migrateTaskRoleArn: taskRole.arn,  // no migrations; reuse task role
            serviceName: `${namePrefix}-chatbot-service`,
            ecsLaunchType: "FARGATE",
            clusterArn: args.clusterArn,
            clusterName: args.clusterName,
            enableContainerInsights: false,
            taskCpu: args.taskCpu,
            taskMemory: args.taskMemory,
            containerPort: args.containerPort,
            containerName: "chatbot",
            healthCheckPath: args.healthCheckPath,
            appEnvironment: args.appEnvironment,
            assignPublicIp: false,
            ecsServiceDesiredCount: 1,
            ecsServiceMinCapacity: 1,
            ecsServiceMaxCapacity: 1,
            cpuTargetValue: 70,
            memoryTargetValue: 80,
            waitForSteadyState: false,
            cloudwatchLogRetentionInDays: args.cloudwatchLogRetentionInDays,
            ecrRepositoryName: args.ecrRepositoryName,
            ecrForceDelete: args.ecrForceDelete,
            allowSeeding: false,
            serviceConnectNamespaceArn: args.serviceConnectNamespaceArn,
            serviceConnectServiceName: "chatbot",
            targetGroupArn: appTargetGroup.arn,
            albListenerDependencies: [listenerRule],
        }, { parent: this });

        // ── Observability ─────────────────────────────────────────────────────

        const alarmActions = args.alarmTopicArn ? [args.alarmTopicArn] : [];

        new ObservabilityComponent("observability", ctx, {
            ecsClusterName: ecsService.clusterName,
            ecsServiceName: ecsService.ecsServiceName,
            albArnSuffix: pulumi.output(args.ingressInputs.albArnSuffix),
            alarmActions,
        }, { parent: this });

        // ── DNS (optional) ────────────────────────────────────────────────────

        const hasCloudflare = !!args.domainName && !!args.cloudflareZoneId &&
            args.cloudflareZoneId !== "" &&
            !!args.cloudflareApiToken &&
            args.cloudflareApiToken !== "TODO: var.cloudflare_api_token";

        if (hasCloudflare && args.domainName && args.cloudflareZoneId) {
            new DnsComponent("dns", ctx, {
                domainName: args.domainName,
                albDnsName: pulumi.output(args.ingressInputs.albDnsName),
                cloudflareZoneId: args.cloudflareZoneId,
                cloudflareProxied: args.cloudflareProxied ?? false,
            }, { parent: this });
        }

        // ── Outputs ───────────────────────────────────────────────────────────

        this.ecsServiceName = ecsService.ecsServiceName;
        this.ecrRepositoryUrl = ecsService.ecrRepositoryUrl;
        this.ecsLogGroupName = ecsService.ecsLogGroupName;

        this.registerOutputs({
            ecsServiceName: this.ecsServiceName,
            ecrRepositoryUrl: this.ecrRepositoryUrl,
            ecsLogGroupName: this.ecsLogGroupName,
        });
    }
}
