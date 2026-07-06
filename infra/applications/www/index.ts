import * as pulumi from "@pulumi/pulumi";
import { StackContext } from "../../components/context";
import { FrontendApplication } from "../frontend-app";

export interface WwwArgs {
    ecsClusterName: pulumi.Input<string>;
    httpsListenerArn: pulumi.Input<string>;
    albDnsName: pulumi.Input<string>;
    vpcId: pulumi.Input<string>;
    privateSubnetIds: pulumi.Input<string>[];
    sgAlbId: pulumi.Input<string>;
    sgVpcEndpointsId: pulumi.Input<string>;
    // ACM cert for the www/marketing domain (regional, pre-created by bootstrap)
    acmCertificateArn: pulumi.Input<string>;
    domainName: string;
    appUrl: string;
    cloudflareZoneId?: string;
    cloudflareApiToken?: string;
    cloudflareProxied?: boolean;
}

export class WwwApplication extends FrontendApplication {
    constructor(name: string, ctx: StackContext, args: WwwArgs, opts?: pulumi.ComponentResourceOptions) {
        super(name, ctx, {
            appName: "www",
            domain: args.domainName,
            dockerContextPath: "../../frontend",
            dockerfilePath: "../../frontend/apps/www/Dockerfile",
            ecsClusterName: args.ecsClusterName,
            httpsListenerArn: args.httpsListenerArn,
            albDnsName: args.albDnsName,
            vpcId: args.vpcId,
            privateSubnetIds: args.privateSubnetIds,
            sgAlbId: args.sgAlbId,
            sgVpcEndpointsId: args.sgVpcEndpointsId,
            acmCertificateArn: args.acmCertificateArn,
            taskCpu: 256,
            taskMemory: 512,
            desiredCount: 1,
            minCapacity: 1,
            maxCapacity: 4,
            environment: {
                APP_URL: args.appUrl,
            },
            cloudflareZoneId: args.cloudflareZoneId,
            cloudflareApiToken: args.cloudflareApiToken,
            cloudflareProxied: args.cloudflareProxied,
        }, opts);
    }
}
