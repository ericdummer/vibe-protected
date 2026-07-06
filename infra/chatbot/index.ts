import * as pulumi from "@pulumi/pulumi";
import { makeContext } from "../components/context";
import { ChatbotApplication } from "../applications/chatbot";

function normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
}

export = async () => {
    const config = new pulumi.Config();
    const awsRegion = config.get("awsRegion") || "us-west-2";
    const projectName = config.get("projectName") || "demo-startup";
    const environment = config.get("environment") || "dev";
    const tags = config.getObject<Record<string, string>>("tags") || {};

    const stack = pulumi.getStack();  // e.g. "stage"
    const foundation = new pulumi.StackReference(`organization/foundation/${stack}`);

    // ── Foundation outputs ────────────────────────────────────────────────────

    const vpcId = foundation.getOutput("vpcId") as pulumi.Output<string>;
    const privateSubnetIds = foundation.getOutput("privateSubnetIds") as pulumi.Output<string[]>;
    const chatSgId = foundation.getOutput("chatSgId") as pulumi.Output<string>;
    const albArn = foundation.getOutput("albArn") as pulumi.Output<string>;
    const albDnsName = foundation.getOutput("albDnsName") as pulumi.Output<string>;
    const albArnSuffix = foundation.getOutput("albArnSuffix") as pulumi.Output<string>;
    const httpsListenerArn = foundation.getOutput("httpsListenerArn") as pulumi.Output<string>;
    const ecsClusterArn = foundation.getOutput("ecsClusterArn") as pulumi.Output<string>;
    const ecsClusterName = foundation.getOutput("ecsClusterName") as pulumi.Output<string>;
    const serviceConnectNamespaceArn = foundation.getOutput("serviceConnectNamespaceArn") as pulumi.Output<string>;

    // ── Local config ──────────────────────────────────────────────────────────

    const containerPort = config.getNumber("containerPort") || 8080;
    const taskCpu = config.getNumber("taskCpu") || 512;
    const taskMemory = config.getNumber("taskMemory") || 1024;
    const cloudwatchLogRetentionInDays = config.getNumber("cloudwatchLogRetentionInDays") || 30;
    const ecrRepositoryName = normalizeOptionalString(config.get("ecrRepositoryName"));
    const ecrForceDelete = config.getBoolean("ecrForceDelete") ?? true;
    const domainName = normalizeOptionalString(config.get("domainName"));
    const cloudflareApiToken = normalizeOptionalString(config.get("cloudflareApiToken") ?? process.env.CLOUDFLARE_API_TOKEN);
    const cloudflareZoneId = config.get("cloudflareZoneId") ?? process.env.CLOUDFLARE_ZONE_ID;
    const cloudflareProxied = config.getBoolean("cloudflareProxied") ?? false;
    const alarmTopicArn = normalizeOptionalString(config.get("alarmTopicArn"));
    const bedrockKbId = config.require("bedrockKbId");
    const bedrockModelId = config.get("bedrockModelId") || "anthropic.claude-3-5-sonnet-20241022-v2:0";
    const certArn = config.require("certArn");
    const chatTokenSigningKeySecretArn = config.require("chatTokenSigningKeySecretArn");

    const ctx = makeContext(projectName, environment, awsRegion, tags);

    // ── Chatbot Service ───────────────────────────────────────────────────────

    const chatbot = new ChatbotApplication("chatbot", ctx, {
        network: {
            vpcId,
            privateSubnetIds: [
                privateSubnetIds.apply(ids => ids[0]),
                privateSubnetIds.apply(ids => ids[1]),
            ],
            chatSgId,
        },
        ingressInputs: {
            albArn,
            albDnsName,
            httpsListenerArn,
            albArnSuffix,
        },
        clusterArn: ecsClusterArn,
        clusterName: ecsClusterName,
        serviceConnectNamespaceArn,
        containerPort,
        healthCheckPath: "/health",
        appEnvironment: {
            BEDROCK_KB_ID: bedrockKbId,
            BEDROCK_MODEL_ID: bedrockModelId,
            CHAT_SIGNING_KEY_SECRET_ARN: chatTokenSigningKeySecretArn,
            AWS_REGION: awsRegion,
        },
        taskCpu,
        taskMemory,
        cloudwatchLogRetentionInDays,
        ecrRepositoryName,
        ecrForceDelete,
        chatTokenSigningKeySecretArn,
        bedrockKbId,
        domainName,
        cloudflareZoneId,
        cloudflareApiToken,
        cloudflareProxied,
        acmCertificateArn: certArn,
        alarmTopicArn,
    });

    return {
        ecsServiceName: chatbot.ecsServiceName,
        ecrRepositoryUrl: chatbot.ecrRepositoryUrl,
        ecsLogGroupName: chatbot.ecsLogGroupName,
    };
};
