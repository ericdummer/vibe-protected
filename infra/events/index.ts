import * as path from "path";
import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import { makeContext } from "../components/context";

export = async () => {
    const config = new pulumi.Config();
    const awsRegion = config.get("awsRegion") || "us-west-2";
    const projectName = config.require("projectName");
    const environment = config.require("environment");
    const tags = config.getObject<Record<string, string>>("tags") || {};

    const mailDomain = config.require("mailDomain");
    const mailAcmCertificateArn = config.require("mailAcmCertificateArn");
    const emailFromAddress = config.require("emailFromAddress");
    const smtpPort = config.requireNumber("smtpPort");
    const slackChannel = config.require("slackChannel");
    const slackWebhookUrl = config.requireSecret("slackWebhookUrl");
    const circuitBreakerAlertEmail = config.require("circuitBreakerAlertEmail");
    const cloudflareZoneId = config.get("cloudflareZoneId") ?? process.env.CLOUDFLARE_ZONE_ID ?? "";
    const cloudflareApiToken = config.get("cloudflareApiToken") ?? process.env.CLOUDFLARE_API_TOKEN ?? "";

    const stack = pulumi.getStack();
    const foundation = new pulumi.StackReference(`organization/foundation/${stack}`);

    const vpcId = foundation.getOutput("vpcId") as pulumi.Output<string>;
    const publicSubnetIds = foundation.getOutput("publicSubnetIds") as pulumi.Output<string[]>;
    const ecsClusterArn = foundation.getOutput("ecsClusterArn") as pulumi.Output<string>;

    const ctx = makeContext(projectName, environment, awsRegion, tags);
    const { namePrefix, commonTags } = ctx;

    const lambdaDir = path.join(__dirname, "lambdas");

    // ── EventBridge Custom Bus ────────────────────────────────────────────────

    const eventBus = new aws.cloudwatch.EventBus("events", {
        name: `${namePrefix}-events`,
        tags: commonTags,
    });

    new aws.cloudwatch.EventArchive("events", {
        name: `${namePrefix}-events-archive`,
        eventSourceArn: eventBus.arn,
        retentionDays: 7,
    });

    // ── Circuit Breaker Alert SNS Topic ───────────────────────────────────────

    const circuitBreakerTopic = new aws.sns.Topic("circuit-breaker", {
        name: `${namePrefix}-circuit-breaker`,
        tags: commonTags,
    });

    new aws.sns.TopicSubscription("circuit-breaker-email-sub", {
        topic: circuitBreakerTopic.arn,
        protocol: "email",
        endpoint: circuitBreakerAlertEmail,
    });

    // ── Slack Webhook Secret (Pulumi-managed) ─────────────────────────────────

    const slackWebhookSecret = new aws.secretsmanager.Secret("slack-webhook", {
        name: `${namePrefix}/slack/webhook`,
        recoveryWindowInDays: environment === "stage" ? 0 : 30,
        tags: commonTags,
    });

    new aws.secretsmanager.SecretVersion("slack-webhook-version", {
        secretId: slackWebhookSecret.id,
        secretString: slackWebhookUrl,
    });

    // ── SQS Queues ────────────────────────────────────────────────────────────

    const emailDlq = new aws.sqs.Queue("email-dlq", {
        name: `${namePrefix}-email-dlq`,
        messageRetentionSeconds: 14 * 24 * 60 * 60,  // 14 days
        tags: commonTags,
    });

    const emailQueue = new aws.sqs.Queue("email-queue", {
        name: `${namePrefix}-email-queue`,
        visibilityTimeoutSeconds: 30,
        messageRetentionSeconds: 4 * 24 * 60 * 60,   // 4 days
        redrivePolicy: pulumi.jsonStringify({
            deadLetterTargetArn: emailDlq.arn,
            maxReceiveCount: 3,
        }),
        tags: commonTags,
    });

    const slackDlq = new aws.sqs.Queue("slack-dlq", {
        name: `${namePrefix}-slack-dlq`,
        messageRetentionSeconds: 14 * 24 * 60 * 60,
        tags: commonTags,
    });

    const slackQueue = new aws.sqs.Queue("slack-queue", {
        name: `${namePrefix}-slack-queue`,
        visibilityTimeoutSeconds: 30,
        messageRetentionSeconds: 4 * 24 * 60 * 60,
        redrivePolicy: pulumi.jsonStringify({
            deadLetterTargetArn: slackDlq.arn,
            maxReceiveCount: 3,
        }),
        tags: commonTags,
    });

    // ── Debug Queue (permanent, 24h retention, catches all events for CLI peering) ──

    const debugQueue = new aws.sqs.Queue("debug-queue", {
        name: `${namePrefix}-debug-queue`,
        messageRetentionSeconds: 24 * 60 * 60,  // 24 hours
        tags: commonTags,
    });

    const debugEventRule = new aws.cloudwatch.EventRule("all-events-debug", {
        name: `${namePrefix}-all-events-debug`,
        eventBusName: eventBus.name,
        eventPattern: JSON.stringify({ source: [{ prefix: "" }] }),
        description: "Catch-all rule - copies every event to the debug queue for CLI inspection",
        tags: commonTags,
    });

    new aws.cloudwatch.EventTarget("all-events-debug-target", {
        rule: debugEventRule.name,
        eventBusName: eventBus.name,
        arn: debugQueue.arn,
    });

    new aws.sqs.QueuePolicy("debug-queue-policy", {
        queueUrl: debugQueue.url,
        policy: pulumi.jsonStringify({
            Version: "2012-10-17",
            Statement: [{
                Effect: "Allow",
                Principal: { Service: "events.amazonaws.com" },
                Action: "sqs:SendMessage",
                Resource: debugQueue.arn,
                Condition: { ArnEquals: { "aws:SourceArn": debugEventRule.arn } },
            }],
        }),
    });

    // ── Lambda IAM Roles ──────────────────────────────────────────────────────

    const lambdaAssumeRoleDoc = aws.iam.getPolicyDocumentOutput({
        statements: [{
            actions: ["sts:AssumeRole"],
            principals: [{ type: "Service", identifiers: ["lambda.amazonaws.com"] }],
        }],
    });

    const lambdaExecRole = new aws.iam.Role("lambda-exec", {
        name: `${namePrefix}-events-lambda-exec`,
        assumeRolePolicy: lambdaAssumeRoleDoc.apply(d => d.json),
        tags: commonTags,
    });

    new aws.iam.RolePolicyAttachment("lambda-exec-basic", {
        role: lambdaExecRole.name,
        policyArn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
    });

    new aws.iam.RolePolicy("lambda-exec-sqs", {
        name: "SqsReceivePolicy",
        role: lambdaExecRole.id,
        policy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Effect: "Allow",
                Action: [
                    "sqs:ReceiveMessage",
                    "sqs:DeleteMessage",
                    "sqs:GetQueueAttributes",
                    "sqs:ChangeMessageVisibility",
                ],
                Resource: "*",
            }],
        }),
    });

    new aws.iam.RolePolicy("lambda-exec-secrets", {
        name: "SecretsManagerPolicy",
        role: lambdaExecRole.id,
        policy: pulumi.interpolate`{
            "Version": "2012-10-17",
            "Statement": [{
                "Effect": "Allow",
                "Action": ["secretsmanager:GetSecretValue"],
                "Resource": "${slackWebhookSecret.arn}"
            }]
        }`,
    });

    const circuitBreakerRole = new aws.iam.Role("circuit-breaker-exec", {
        name: `${namePrefix}-circuit-breaker-exec`,
        assumeRolePolicy: lambdaAssumeRoleDoc.apply(d => d.json),
        tags: commonTags,
    });

    new aws.iam.RolePolicyAttachment("circuit-breaker-basic", {
        role: circuitBreakerRole.name,
        policyArn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
    });

    new aws.iam.RolePolicy("circuit-breaker-policy", {
        name: "CircuitBreakerPolicy",
        role: circuitBreakerRole.id,
        policy: pulumi.interpolate`{
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Effect": "Allow",
                    "Action": ["lambda:PutFunctionConcurrency"],
                    "Resource": "*"
                },
                {
                    "Effect": "Allow",
                    "Action": ["sns:Publish"],
                    "Resource": "${circuitBreakerTopic.arn}"
                }
            ]
        }`,
    });

    // ── Lambda Functions ──────────────────────────────────────────────────────

    const emailNotifierFn = new aws.lambda.Function("email-notifier", {
        name: `${namePrefix}-email-notifier`,
        runtime: aws.lambda.Runtime.Python3d12,
        handler: "email_notifier.handler",
        code: new pulumi.asset.AssetArchive({
            "email_notifier.py": new pulumi.asset.FileAsset(
                path.join(lambdaDir, "email_notifier.py"),
            ),
        }),
        role: lambdaExecRole.arn,
        timeout: 30,
        environment: {
            variables: {
                SMTP_HOST: mailDomain,
                SMTP_PORT: String(smtpPort),
                EMAIL_FROM: emailFromAddress,
            },
        },
        tags: commonTags,
    });

    const slackNotifierFn = new aws.lambda.Function("slack-notifier", {
        name: `${namePrefix}-slack-notifier`,
        runtime: aws.lambda.Runtime.Python3d12,
        handler: "slack_notifier.handler",
        code: new pulumi.asset.AssetArchive({
            "slack_notifier.py": new pulumi.asset.FileAsset(
                path.join(lambdaDir, "slack_notifier.py"),
            ),
        }),
        role: lambdaExecRole.arn,
        timeout: 30,
        environment: {
            variables: {
                SLACK_WEBHOOK_SECRET_ARN: slackWebhookSecret.arn,
                SLACK_CHANNEL: slackChannel,
            },
        },
        tags: commonTags,
    });

    const circuitBreakerFn = new aws.lambda.Function("circuit-breaker", {
        name: `${namePrefix}-circuit-breaker`,
        runtime: aws.lambda.Runtime.Python3d12,
        handler: "circuit_breaker.handler",
        code: new pulumi.asset.AssetArchive({
            "circuit_breaker.py": new pulumi.asset.FileAsset(
                path.join(lambdaDir, "circuit_breaker.py"),
            ),
        }),
        role: circuitBreakerRole.arn,
        timeout: 30,
        environment: {
            variables: {
                TARGET_FUNCTION_ARNS: pulumi.interpolate`${emailNotifierFn.arn},${slackNotifierFn.arn}`,
            },
        },
        tags: commonTags,
    });

    // ── SQS Event Source Mappings ─────────────────────────────────────────────

    new aws.lambda.EventSourceMapping("email-esm", {
        eventSourceArn: emailQueue.arn,
        functionName: emailNotifierFn.arn,
        batchSize: 1,
        functionResponseTypes: ["ReportBatchItemFailures"],
    });

    new aws.lambda.EventSourceMapping("slack-esm", {
        eventSourceArn: slackQueue.arn,
        functionName: slackNotifierFn.arn,
        batchSize: 1,
        functionResponseTypes: ["ReportBatchItemFailures"],
    });

    // ── Circuit Breaker -CloudWatch Alarms ───────────────────────────────────

    new aws.cloudwatch.MetricAlarm("email-dlq-alarm", {
        name: `${namePrefix}-email-dlq-depth`,
        comparisonOperator: "GreaterThanThreshold",
        evaluationPeriods: 1,
        metricName: "ApproximateNumberOfMessagesVisible",
        namespace: "AWS/SQS",
        period: 60,
        statistic: "Maximum",
        threshold: 0,
        dimensions: { QueueName: emailDlq.name },
        alarmDescription: "Email DLQ has messages -circuit breaker will open",
        alarmActions: [circuitBreakerTopic.arn],
        tags: commonTags,
    });

    new aws.cloudwatch.MetricAlarm("slack-dlq-alarm", {
        name: `${namePrefix}-slack-dlq-depth`,
        comparisonOperator: "GreaterThanThreshold",
        evaluationPeriods: 1,
        metricName: "ApproximateNumberOfMessagesVisible",
        namespace: "AWS/SQS",
        period: 60,
        statistic: "Maximum",
        threshold: 0,
        dimensions: { QueueName: slackDlq.name },
        alarmDescription: "Slack DLQ has messages -circuit breaker will open",
        alarmActions: [circuitBreakerTopic.arn],
        tags: commonTags,
    });

    // SNS → circuit breaker Lambda
    new aws.lambda.Permission("circuit-breaker-sns-invoke", {
        action: "lambda:InvokeFunction",
        function: circuitBreakerFn.name,
        principal: "sns.amazonaws.com",
        sourceArn: circuitBreakerTopic.arn,
    });

    new aws.sns.TopicSubscription("circuit-breaker-lambda-sub", {
        topic: circuitBreakerTopic.arn,
        protocol: "lambda",
        endpoint: circuitBreakerFn.arn,
    });

    // ── Circuit Breaker -Probe Schedule ─────────────────────────────────────

    const probeRule = new aws.cloudwatch.EventRule("circuit-breaker-probe", {
        name: `${namePrefix}-circuit-breaker-probe`,
        scheduleExpression: "rate(5 minutes)",
        description: "Probe circuit breaker - restore concurrency=1 after open",
        tags: commonTags,
    });

    new aws.cloudwatch.EventTarget("circuit-breaker-probe-target", {
        rule: probeRule.name,
        arn: circuitBreakerFn.arn,
        input: JSON.stringify({ action: "probe" }),
    });

    new aws.lambda.Permission("circuit-breaker-probe-invoke", {
        action: "lambda:InvokeFunction",
        function: circuitBreakerFn.name,
        principal: "events.amazonaws.com",
        sourceArn: probeRule.arn,
    });

    // ── EventBridge Rules → SQS ───────────────────────────────────────────────

    const accountCreatedPattern = JSON.stringify({
        source: ["app.backend"],
        "detail-type": ["account.created"],
    });

    const emailEventRule = new aws.cloudwatch.EventRule("account-created-email", {
        name: `${namePrefix}-account-created-email`,
        eventBusName: eventBus.name,
        eventPattern: accountCreatedPattern,
        description: "Route account.created events to the email queue",
        tags: commonTags,
    });

    new aws.cloudwatch.EventTarget("account-created-email-target", {
        rule: emailEventRule.name,
        eventBusName: eventBus.name,
        arn: emailQueue.arn,
    });

    new aws.sqs.QueuePolicy("email-queue-policy", {
        queueUrl: emailQueue.url,
        policy: pulumi.jsonStringify({
            Version: "2012-10-17",
            Statement: [{
                Effect: "Allow",
                Principal: { Service: "events.amazonaws.com" },
                Action: "sqs:SendMessage",
                Resource: emailQueue.arn,
                Condition: { ArnEquals: { "aws:SourceArn": emailEventRule.arn } },
            }],
        }),
    });

    const slackEventRule = new aws.cloudwatch.EventRule("account-created-slack", {
        name: `${namePrefix}-account-created-slack`,
        eventBusName: eventBus.name,
        eventPattern: accountCreatedPattern,
        description: "Route account.created events to the Slack queue",
        tags: commonTags,
    });

    new aws.cloudwatch.EventTarget("account-created-slack-target", {
        rule: slackEventRule.name,
        eventBusName: eventBus.name,
        arn: slackQueue.arn,
    });

    new aws.sqs.QueuePolicy("slack-queue-policy", {
        queueUrl: slackQueue.url,
        policy: pulumi.jsonStringify({
            Version: "2012-10-17",
            Statement: [{
                Effect: "Allow",
                Principal: { Service: "events.amazonaws.com" },
                Action: "sqs:SendMessage",
                Resource: slackQueue.arn,
                Condition: { ArnEquals: { "aws:SourceArn": slackEventRule.arn } },
            }],
        }),
    });

    // ── Mailpit (ECS Fargate) ─────────────────────────────────────────────────

    // Mailpit is a dev/test email catcher -it runs in public subnets with
    // a public IP so it can pull from Docker Hub and so Lambda (outside VPC)
    // can reach it via the NLB. Ports 1025 and 8025 are intentionally open
    // from 0.0.0.0/0 (exception to the 0.0.0.0/0 mandate for this dev tool).
    const mailpitSg = new aws.ec2.SecurityGroup("mailpit-sg", {
        name: `${namePrefix}-mailpit-sg`,
        description: "Mailpit SMTP (1025) and HTTP UI (8025) - dev/test email catcher",
        vpcId,
        ingress: [
            {
                description: "SMTP - Lambda reaches Mailpit via NLB public endpoint",
                fromPort: 1025,
                toPort: 1025,
                protocol: "tcp",
                cidrBlocks: ["0.0.0.0/0"],
            },
            {
                description: "Mailpit HTTP UI via NLB",
                fromPort: 8025,
                toPort: 8025,
                protocol: "tcp",
                cidrBlocks: ["0.0.0.0/0"],
            },
        ],
        egress: [{
            description: "HTTPS for Docker Hub image pull",
            fromPort: 443,
            toPort: 443,
            protocol: "tcp",
            cidrBlocks: ["0.0.0.0/0"],
        }],
        tags: std.mergeOutput({
            input: [commonTags, { name: `${namePrefix}-mailpit-sg` }],
        }).apply(r => r.result),
    });

    const mailpitLogGroup = new aws.cloudwatch.LogGroup("mailpit-logs", {
        name: `/${namePrefix}/mailpit`,
        retentionInDays: 30,
        tags: commonTags,
    });

    const mailpitTaskExecAssumeRole = aws.iam.getPolicyDocumentOutput({
        statements: [{
            actions: ["sts:AssumeRole"],
            principals: [{ type: "Service", identifiers: ["ecs-tasks.amazonaws.com"] }],
        }],
    });

    const mailpitTaskExecRole = new aws.iam.Role("mailpit-task-exec", {
        name: `${namePrefix}-mailpit-task-exec`,
        assumeRolePolicy: mailpitTaskExecAssumeRole.apply(d => d.json),
        tags: commonTags,
    });

    new aws.iam.RolePolicyAttachment("mailpit-task-exec-policy", {
        role: mailpitTaskExecRole.name,
        policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
    });

    const mailpitTaskRole = new aws.iam.Role("mailpit-task", {
        name: `${namePrefix}-mailpit-task`,
        assumeRolePolicy: mailpitTaskExecAssumeRole.apply(d => d.json),
        tags: commonTags,
    });

    const mailpitTaskDef = new aws.ecs.TaskDefinition("mailpit", {
        family: `${namePrefix}-mailpit`,
        networkMode: "awsvpc",
        requiresCompatibilities: ["FARGATE"],
        cpu: "256",
        memory: "512",
        executionRoleArn: mailpitTaskExecRole.arn,
        taskRoleArn: mailpitTaskRole.arn,
        containerDefinitions: pulumi.jsonStringify([{
            name: "mailpit",
            image: "axllent/mailpit:latest",
            portMappings: [
                { containerPort: 8025, protocol: "tcp" },
                { containerPort: 1025, protocol: "tcp" },
            ],
            logConfiguration: {
                logDriver: "awslogs",
                options: {
                    "awslogs-group": mailpitLogGroup.name,
                    "awslogs-region": awsRegion,
                    "awslogs-stream-prefix": "mailpit",
                },
            },
        }]),
        tags: commonTags,
    });

    // ── Mailpit NLB ───────────────────────────────────────────────────────────

    const mailpitNlb = new aws.lb.LoadBalancer("mailpit-nlb", {
        name: `${namePrefix}-mailpit-nlb`,
        internal: false,
        loadBalancerType: "network",
        subnets: [
            publicSubnetIds.apply(ids => ids[0]),
            publicSubnetIds.apply(ids => ids[1]),
        ],
        tags: commonTags,
    });

    // Target group for the HTTP UI (port 8025)
    const mailpitUiTg = new aws.lb.TargetGroup("mailpit-ui-tg", {
        name: `${namePrefix}-mailpit-ui`,
        port: 8025,
        protocol: "TCP",
        targetType: "ip",
        vpcId,
        healthCheck: {
            protocol: "HTTP",
            path: "/",
            port: "8025",
            healthyThreshold: 2,
            unhealthyThreshold: 2,
            interval: 30,
        },
        tags: commonTags,
    });

    // TLS listener 443 → Mailpit UI (8025)
    new aws.lb.Listener("mailpit-ui-listener", {
        loadBalancerArn: mailpitNlb.arn,
        port: 443,
        protocol: "TLS",
        certificateArn: mailAcmCertificateArn,
        sslPolicy: "ELBSecurityPolicy-TLS13-1-2-2021-06",
        defaultActions: [{
            type: "forward",
            targetGroupArn: mailpitUiTg.arn,
        }],
    });

    // Target group for SMTP (port 1025)
    const mailpitSmtpTg = new aws.lb.TargetGroup("mailpit-smtp-tg", {
        name: `${namePrefix}-mailpit-smtp`,
        port: 1025,
        protocol: "TCP",
        targetType: "ip",
        vpcId,
        healthCheck: {
            protocol: "TCP",
            port: "1025",
            healthyThreshold: 2,
            unhealthyThreshold: 2,
            interval: 30,
        },
        tags: commonTags,
    });

    // TCP listener 1025 → Mailpit SMTP (1025)
    new aws.lb.Listener("mailpit-smtp-listener", {
        loadBalancerArn: mailpitNlb.arn,
        port: 1025,
        protocol: "TCP",
        defaultActions: [{
            type: "forward",
            targetGroupArn: mailpitSmtpTg.arn,
        }],
    });

    new aws.ecs.Service("mailpit", {
        name: `${namePrefix}-mailpit`,
        cluster: ecsClusterArn,
        taskDefinition: mailpitTaskDef.arn,
        launchType: "FARGATE",
        desiredCount: 1,
        networkConfiguration: {
            subnets: [
                publicSubnetIds.apply(ids => ids[0]),
                publicSubnetIds.apply(ids => ids[1]),
            ],
            securityGroups: [mailpitSg.id],
            assignPublicIp: true,
        },
        loadBalancers: [
            {
                targetGroupArn: mailpitUiTg.arn,
                containerName: "mailpit",
                containerPort: 8025,
            },
            {
                targetGroupArn: mailpitSmtpTg.arn,
                containerName: "mailpit",
                containerPort: 1025,
            },
        ],
        tags: commonTags,
    }, { dependsOn: [mailpitNlb] });

    // ── Cloudflare DNS ────────────────────────────────────────────────────────

    if (cloudflareZoneId && cloudflareApiToken) {
        const cloudflare = await import("@pulumi/cloudflare");
        new cloudflare.DnsRecord("mailpit-dns", {
            zoneId: cloudflareZoneId,
            name: mailDomain,
            type: "CNAME",
            content: mailpitNlb.dnsName,
            proxied: false,
            ttl: 300,
        });
    }

    // ── Outputs ───────────────────────────────────────────────────────────────

    return {
        eventBusArn: eventBus.arn,
        eventBusName: eventBus.name,
        mailpitUrl: pulumi.interpolate`https://${mailDomain}`,
        emailQueueDlqUrl: emailDlq.url,
        slackQueueDlqUrl: slackDlq.url,
    };
};
