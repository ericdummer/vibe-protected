import * as pulumi from "@pulumi/pulumi";
import { StackContext } from "../../components/context";
import { FrontendApplication } from "../frontend-app";

export interface AppArgs {
    ecsClusterName: pulumi.Input<string>;
    httpsListenerArn: pulumi.Input<string>;
    albDnsName: pulumi.Input<string>;
    vpcId: pulumi.Input<string>;
    privateSubnetIds: pulumi.Input<string>[];
    sgAlbId: pulumi.Input<string>;
    sgVpcEndpointsId: pulumi.Input<string>;
    // ACM cert for app.dummer.us (regional, pre-created by bootstrap)
    acmCertificateArn: pulumi.Input<string>;
    // Cognito secret ARN — contains userPoolId, clientId, clientSecret
    cognitoSecretArn: pulumi.Input<string>;
    authSecret: pulumi.Input<string>;
    apiUrl: pulumi.Input<string>;
    domainName: string;
    cloudflareZoneId?: string;
    cloudflareApiToken?: string;
    cloudflareProxied?: boolean;
    serviceConnectNamespaceArn?: pulumi.Input<string>;
    sgEcsTasksId?: pulumi.Input<string>;
}

export class AppApplication extends FrontendApplication {
    constructor(name: string, ctx: StackContext, args: AppArgs, opts?: pulumi.ComponentResourceOptions) {
        super(name, ctx, {
            appName: "app",
            domain: args.domainName,
            dockerContextPath: "../../frontend",
            dockerfilePath: "../../frontend/apps/app/Dockerfile",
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
                NEXTAUTH_URL: `https://${args.domainName}`,
                API_URL: args.serviceConnectNamespaceArn ? "http://api:8000" : args.apiUrl,
            },
            secrets: [
                { name: "COGNITO_USER_POOL_ID",  valueFrom: pulumi.interpolate`${args.cognitoSecretArn}:userPoolId::` },
                { name: "COGNITO_CLIENT_ID",     valueFrom: pulumi.interpolate`${args.cognitoSecretArn}:clientId::` },
                { name: "COGNITO_CLIENT_SECRET", valueFrom: pulumi.interpolate`${args.cognitoSecretArn}:clientSecret::` },
                { name: "AUTH_SECRET",           valueFrom: args.authSecret },
            ],
            cloudflareZoneId: args.cloudflareZoneId,
            cloudflareApiToken: args.cloudflareApiToken,
            cloudflareProxied: args.cloudflareProxied,
            serviceConnectNamespaceArn: args.serviceConnectNamespaceArn,
            sgEcsTasksId: args.sgEcsTasksId,
        }, opts);
    }
}
