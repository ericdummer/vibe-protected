import * as pulumi from "@pulumi/pulumi";
import { makeContext } from "../components/context";
import { WwwApplication } from "../applications/www";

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
    const wwwAcmCertificateArn = foundation.getOutput("wwwAcmCertificateArn") as pulumi.Output<string>;

    // ── Local config ──────────────────────────────────────────────────────────

    const cloudflareApiToken = config.get("cloudflareApiToken") ?? process.env.CLOUDFLARE_API_TOKEN;
    const cloudflareZoneId = config.get("cloudflareZoneId") ?? process.env.CLOUDFLARE_ZONE_ID;
    const cloudflareProxied = config.getBoolean("cloudflareProxied") || false;
    const domainName = config.require("domainName");
    const appUrl = config.require("appUrl");

    const ctx = makeContext(projectName, environment, awsRegion, tags);

    // ── WWW / Marketing Frontend ──────────────────────────────────────────────

    const wwwService = new WwwApplication("www", ctx, {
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
        acmCertificateArn: wwwAcmCertificateArn,
        domainName,
        appUrl,
        cloudflareZoneId,
        cloudflareApiToken,
        cloudflareProxied,
    });

    // ── Outputs ───────────────────────────────────────────────────────────────

    return {
        ecrRepositoryUrl: wwwService.ecrRepositoryUrl,
        ecsServiceName: wwwService.ecsServiceName,
    };
};
