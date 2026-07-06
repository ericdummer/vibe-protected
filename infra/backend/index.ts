import * as pulumi from "@pulumi/pulumi";
import { makeContext } from "../components/context";
import { HttpApiApplication } from "../applications/http-api";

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

    // Resolve the foundation stack reference.
    // For a self-managed S3 backend: use "organization/foundation/<stack>" or
    // just "foundation/<stack>" depending on how PULUMI_BACKEND_URL is configured.
    // Verify the format against your actual Pulumi backend before first deploy.
    const stack = pulumi.getStack();  // e.g. "stage"
    const foundation = new pulumi.StackReference(`organization/foundation/${stack}`);
    const events = new pulumi.StackReference(`organization/events/${stack}`);

    // ── Read foundation outputs ───────────────────────────────────────────────

    const vpcId = foundation.getOutput("vpcId") as pulumi.Output<string>;
    const vpcCidrBlock = foundation.getOutput("vpcCidrBlock") as pulumi.Output<string>;
    const publicSubnetIds = foundation.getOutput("publicSubnetIds") as pulumi.Output<string[]>;
    const privateSubnetIds = foundation.getOutput("privateSubnetIds") as pulumi.Output<string[]>;
    const sgAlbId = foundation.getOutput("sgAlbId") as pulumi.Output<string>;
    const sgEcsTasksId = foundation.getOutput("sgEcsTasksId") as pulumi.Output<string>;
    const sgEcsInstancesId = foundation.getOutput("sgEcsInstancesId") as pulumi.Output<string | undefined>;
    const albArn = foundation.getOutput("albArn") as pulumi.Output<string>;
    const albDnsName = foundation.getOutput("albDnsName") as pulumi.Output<string>;
    const albArnSuffix = foundation.getOutput("albArnSuffix") as pulumi.Output<string>;
    const httpsListenerArn = foundation.getOutput("httpsListenerArn") as pulumi.Output<string>;
    const ecsClusterName = foundation.getOutput("ecsClusterName") as pulumi.Output<string>;
    const ecsClusterArn = foundation.getOutput("ecsClusterArn") as pulumi.Output<string>;
    const ecsCapacityProviderName = foundation.getOutput("ecsCapacityProviderName") as pulumi.Output<string | undefined>;
    const appDatabaseArn = foundation.getOutput("appDatabaseArn") as pulumi.Output<string>;
    const clusterResourceId = foundation.getOutput("clusterResourceId") as pulumi.Output<string>;
    const cognitoSecretArn = foundation.getOutput("cognitoSecretArn") as pulumi.Output<string>;
    const cognitoUserPoolId = foundation.getOutput("cognitoUserPoolId") as pulumi.Output<string>;
    const redshiftWorkgroupArn = foundation.getOutput("redshiftIntegrationArn") as pulumi.Output<string | undefined>;
    const redshiftWorkgroupName = foundation.getOutput("redshiftWorkgroupName") as pulumi.Output<string | undefined>;
    const redshiftEndpoint = foundation.getOutput("redshiftEndpoint") as pulumi.Output<string | undefined>;
    const redshiftPort = foundation.getOutput("redshiftPort") as pulumi.Output<number | undefined>;
    const redshiftDatabaseName = foundation.getOutput("redshiftDatabaseName") as pulumi.Output<string | undefined>;
    const redshiftDbUser = foundation.getOutput("redshiftDbUser") as pulumi.Output<string | undefined>;
    const redshiftReportingSchema = foundation.getOutput("redshiftReportingSchema") as pulumi.Output<string | undefined>;
    const redshiftSmokeTestView = foundation.getOutput("redshiftSmokeTestView") as pulumi.Output<string | undefined>;

    const eventBusArn = events.getOutput("eventBusArn") as pulumi.Output<string>;
    const serviceConnectNamespaceArn = foundation.getOutput("serviceConnectNamespaceArn") as pulumi.Output<string>;

    // ── Local config ──────────────────────────────────────────────────────────

    const ecsLaunchType = config.get("ecsLaunchType") || "EC2";
    const domainName = normalizeOptionalString(config.get("domainName"));
    const ecrRepositoryName = normalizeOptionalString(config.get("ecrRepositoryName"));
    const ecrForceDelete = config.getBoolean("ecrForceDelete") ?? true;
    const taskCpu = config.getNumber("taskCpu") || 512;
    const taskMemory = config.getNumber("taskMemory") || 1024;
    const containerPort = config.getNumber("containerPort") || 8000;
    const healthCheckPath = config.get("healthCheckPath") || "/health";
    const appEnvironment = config.getObject<Record<string, string>>("appEnvironment") || {
        APP_NAME: "Demo Startup API",
        DEBUG: "false",
    };
    const assignPublicIp = config.getBoolean("assignPublicIp") || false;
    const ecsServiceDesiredCount = config.getNumber("ecsServiceDesiredCount") || 2;
    const ecsServiceMinCapacity = config.getNumber("ecsServiceMinCapacity") || 2;
    const ecsServiceMaxCapacity = config.getNumber("ecsServiceMaxCapacity") || 6;
    const cpuTargetValue = config.getNumber("cpuTargetValue") || 60;
    const memoryTargetValue = config.getNumber("memoryTargetValue") || 70;
    const waitForSteadyState = config.getBoolean("waitForSteadyState") || false;
    const cloudwatchLogRetentionInDays = config.getNumber("cloudwatchLogRetentionInDays") || 30;
    const alarmTopicArn = normalizeOptionalString(config.get("alarmTopicArn"));
    const allowSeeding = config.getBoolean("allowSeeding") ?? false;
    const deregistrationDelay = config.getNumber("deregistrationDelay") ?? 30;
    const cloudflareApiToken = normalizeOptionalString(config.get("cloudflareApiToken") ?? process.env.CLOUDFLARE_API_TOKEN);
    const cloudflareZoneId = config.get("cloudflareZoneId") ?? process.env.CLOUDFLARE_ZONE_ID;
    const cloudflareProxied = config.getBoolean("cloudflareProxied") || false;
    const acmCertificateArn = normalizeOptionalString(config.get("acmCertificateArn"));

    // Database usernames and auth mode — duplicated from foundation config for simplicity.
    // These rarely change, and keeping them here avoids type-widening Output<string> → string.
    const appDbUsername = config.get("appDbUsername") || "demoapp_app";
    const migrateDbUsername = config.get("migrateDbUsername") || "demoapp_migrate";
    const dbUseIamAuth = config.getBoolean("dbUseIamAuth") ?? true;

    const namePrefix = `${projectName}-${environment}`;
    const serviceName = `${namePrefix}-api-service`;
    const containerName = `${projectName}-app`;

    // ── StackContext ──────────────────────────────────────────────────────────

    const ctx = makeContext(projectName, environment, awsRegion, tags);

    // ── Backend API Service ───────────────────────────────────────────────────

    const app = new HttpApiApplication("app", ctx, {
        network: {
            vpcId,
            vpcCidrBlock,
            publicSubnetIds: [
                publicSubnetIds.apply(ids => ids[0]),
                publicSubnetIds.apply(ids => ids[1]),
            ],
            privateSubnetIds: [
                privateSubnetIds.apply(ids => ids[0]),
                privateSubnetIds.apply(ids => ids[1]),
            ],
            sgAlbId,
            sgEcsTasksId,
            sgEcsInstancesId,
        },
        database: {
            appDatabaseArn,
            redshiftWorkgroupArn,
            redshiftWorkgroupName,
            redshiftEndpoint,
            redshiftPort,
            redshiftDatabaseName,
            redshiftDbUser,
            redshiftReportingSchema,
            redshiftSmokeTestView,
            clusterResourceId,
            appDbUsername,
            migrateDbUsername,
            dbUseIamAuth,
        },
        serviceName,
        containerPort,
        healthCheckPath,
        containerName,
        appEnvironment,
        ecsLaunchType,
        taskCpu,
        taskMemory,
        assignPublicIp,
        ecsServiceDesiredCount,
        ecsServiceMinCapacity,
        ecsServiceMaxCapacity,
        cpuTargetValue,
        memoryTargetValue,
        waitForSteadyState,
        enableContainerInsights: false,  // managed by foundation cluster
        cloudwatchLogRetentionInDays,
        alarmTopicArn,
        ecrRepositoryName,
        ecrForceDelete,
        allowSeeding,
        cognito: { cognitoSecretArn },
        eventBusArn,
        domainName,
        cloudflareZoneId,
        cloudflareProxied,
        cloudflareApiToken,
        acmCertificateArn,
        // External ALB + cluster from foundation stack
        ingressInputs: {
            albArn,
            albDnsName,
            albArnSuffix,
            httpsListenerArn,
        },
        clusterArn: ecsClusterArn,
        clusterName: ecsClusterName,
        capacityProviderName: ecsCapacityProviderName,
        // ALB config not needed (skipped via ingressInputs)
        albEnableDeletionProtection: false,
        enableWaf: false,
        wafRateLimit: 1000,
        serviceConnectNamespaceArn,
        deregistrationDelay,
    });

    // ── Outputs ───────────────────────────────────────────────────────────────

    return {
        appUrl: app.appUrl,
        ecsServiceName: app.ecsServiceName,
        ecrRepositoryUrl: app.ecrRepositoryUrl,
        containerImage: app.containerImage,
        migrationTaskDefinitionFamily: app.migrationTaskDefinitionFamily,
        appTaskDefinitionFamily: app.appTaskDefinitionFamily,
        appContainerName: app.appContainerName,
        ecsLogGroupName: app.ecsLogGroupName,
        seedTaskDefinitionFamily: app.seedTaskDefinitionFamily,
        // Foundation pass-throughs needed by CI (migration, seed, and Cognito seeding)
        ecsClusterName,
        privateSubnetIds,
        ecsTasksSecurityGroupId: sgEcsTasksId,
        cognitoUserPoolId,
    };
};
