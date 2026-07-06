import * as pulumi from "@pulumi/pulumi";
import { makeContext } from "../components/context";
import { AppApplication } from "../applications/app";

export = async () => {
    const config = new pulumi.Config();
    const awsRegion = config.get("awsRegion") || "us-west-2";
    const projectName = config.get("projectName") || "demo-startup";
    const environment = config.get("environment") || "dev";
    const tags = config.getObject<Record<string, string>>("tags") || {};

    // Resolve the foundation stack reference.
    // For a self-managed S3 backend: use "organization/foundation/<stack>" or
    // just "foundation/<stack>" depending on how PULUMI_BACKEND_URL is configured.
    const stack = pulumi.getStack();  // e.g. "stage"
    const foundation = new pulumi.StackReference(`organization/foundation/${stack}`);

    // ── Read foundation outputs ───────────────────────────────────────────────

    const vpcId = foundation.getOutput("vpcId") as pulumi.Output<string>;
    const privateSubnetIds = foundation.getOutput("privateSubnetIds") as pulumi.Output<string[]>;
    const sgAlbId = foundation.getOutput("sgAlbId") as pulumi.Output<string>;
    const sgVpcEndpointsId = foundation.getOutput("sgVpcEndpointsId") as pulumi.Output<string>;
    const albDnsName = foundation.getOutput("albDnsName") as pulumi.Output<string>;
    const httpsListenerArn = foundation.getOutput("httpsListenerArn") as pulumi.Output<string>;
    const ecsClusterName = foundation.getOutput("ecsClusterName") as pulumi.Output<string>;
    const cognitoSecretArn = foundation.getOutput("cognitoSecretArn") as pulumi.Output<string>;
    const authSecretArn = foundation.getOutput("authSecretArn") as pulumi.Output<string>;
    const serviceConnectNamespaceArn = foundation.getOutput("serviceConnectNamespaceArn") as pulumi.Output<string>;
    const sgEcsTasksId = foundation.getOutput("sgEcsTasksId") as pulumi.Output<string>;
    const appAcmCertificateArn = foundation.getOutput("appAcmCertificateArn") as pulumi.Output<string>;

    // ── Local config ──────────────────────────────────────────────────────────

    const cloudflareApiToken = config.get("cloudflareApiToken") ?? process.env.CLOUDFLARE_API_TOKEN;
    const cloudflareZoneId = config.get("cloudflareZoneId") ?? process.env.CLOUDFLARE_ZONE_ID;
    const cloudflareProxied = config.getBoolean("cloudflareProxied") || false;
    const apiUrl = config.require("apiUrl");
    const domainName = config.require("domainName");

    const ctx = makeContext(projectName, environment, awsRegion, tags);

    // ── App Frontend ──────────────────────────────────────────────────────────

    const appService = new AppApplication("app", ctx, {
        ecsClusterName,
        httpsListenerArn,
        albDnsName,
        vpcId,
        privateSubnetIds: [
            privateSubnetIds.apply(ids => ids[0]),
            privateSubnetIds.apply(ids => ids[1]),
        ],
        sgAlbId,
        sgVpcEndpointsId,
        acmCertificateArn: appAcmCertificateArn,
        cognitoSecretArn,
        authSecret: authSecretArn,
        apiUrl,
        domainName,
        cloudflareZoneId,
        cloudflareApiToken,
        cloudflareProxied,
        serviceConnectNamespaceArn,
        sgEcsTasksId,
    });

    // ── Outputs ───────────────────────────────────────────────────────────────

    return {
        ecrRepositoryUrl: appService.ecrRepositoryUrl,
        ecsServiceName: appService.ecsServiceName,
    };
};
