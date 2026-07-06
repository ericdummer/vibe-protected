import * as pulumi from "@pulumi/pulumi";
import * as cloudflare from "@pulumi/cloudflare";
import { StackContext } from "../context";

export interface DnsArgs {
    domainName: string;
    albDnsName: pulumi.Input<string>;
    cloudflareZoneId: string;
    cloudflareProxied: boolean;
    comment?: pulumi.Input<string>;
}

export class DnsComponent extends pulumi.ComponentResource {
    constructor(name: string, ctx: StackContext, args: DnsArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:DnsComponent", name, {}, opts);

        const { projectName, environment } = ctx;

        new cloudflare.DnsRecord(name, {
            zoneId: args.cloudflareZoneId,
            name: args.domainName,
            type: "CNAME",
            content: args.albDnsName,
            proxied: args.cloudflareProxied,
            ttl: args.cloudflareProxied ? 1 : 300,
            comment: args.comment ?? pulumi.interpolate`${projectName} ${environment} — API backend (ALB)`,
        }, { parent: this });

        this.registerOutputs({});
    }
}
