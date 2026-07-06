import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import { StackContext } from "../context";

export interface IngressNetworkInputs {
    vpcId: pulumi.Input<string>;
    publicSubnetIds: pulumi.Input<string>[];
    sgAlbId: pulumi.Input<string>;
}

export interface IngressArgs {
    network: IngressNetworkInputs;
    // Required only when createDefaultTargetGroup is true (the default).
    containerPort?: number;
    healthCheckPath?: string;
    albEnableDeletionProtection: boolean;
    enableWaf: boolean;
    wafRateLimit: number;
    acmCertificateArn?: string;
    // Set to false in foundation: HTTPS listener uses fixed-response 404 instead of a target group.
    // Each service stack then adds its own host-header listener rule + target group.
    // Default: true (backward-compatible — always creates a target group).
    createDefaultTargetGroup?: boolean;
    albIdleTimeoutSeconds?: number; // default 60; increase to 300+ for SSE streaming
    // 0 = instant task removal (no connection draining); safe for ephemeral/stage envs.
    // Default 30 avoids mid-flight request drops during rolling deploys in prod.
    deregistrationDelay?: number;
}

export class IngressComponent extends pulumi.ComponentResource {
    public readonly albArn: pulumi.Output<string>;
    public readonly albArnSuffix: pulumi.Output<string>;
    public readonly albDnsName: pulumi.Output<string>;
    public readonly albZoneId: pulumi.Output<string>;
    // Defined only when createDefaultTargetGroup is true (the default).
    public readonly targetGroupArn: pulumi.Output<string> | undefined;
    public readonly listenerArns: pulumi.Output<string>[];
    public readonly listenerResources: pulumi.Resource[];

    constructor(name: string, ctx: StackContext, args: IngressArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:IngressComponent", name, {}, opts);

        const { namePrefix, commonTags } = ctx;
        const createDefaultTg = args.createDefaultTargetGroup !== false;

        // ── Application Load Balancer ─────────────────────────────────────────

        const appAlb = new aws.lb.LoadBalancer("app", {
            name: `${namePrefix}-alb`,
            loadBalancerType: "application",
            internal: false,
            securityGroups: [args.network.sgAlbId],
            subnets: args.network.publicSubnetIds,
            enableDeletionProtection: args.albEnableDeletionProtection,
            idleTimeout: args.albIdleTimeoutSeconds ?? 60,
            dropInvalidHeaderFields: true,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-alb` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        // ── Default Target Group (optional) ───────────────────────────────────
        // When createDefaultTargetGroup is false (foundation mode), skip the TG.
        // Each service stack adds its own TG + listener rule.

        let targetGroupArn: pulumi.Output<string> | undefined;
        if (createDefaultTg) {
            const appTargetGroup = new aws.lb.TargetGroup("app", {
                name: `${namePrefix}-tg`,
                port: args.containerPort!,
                protocol: "HTTP",
                targetType: "ip",
                vpcId: args.network.vpcId,
                deregistrationDelay: args.deregistrationDelay ?? 30,
                healthCheck: {
                    enabled: true,
                    path: args.healthCheckPath!,
                    healthyThreshold: 2,
                    unhealthyThreshold: 3,
                    timeout: 5,
                    interval: 10,
                    matcher: "200-399",
                },
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-tg` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });
            targetGroupArn = appTargetGroup.arn;
        }

        // ── Listeners ─────────────────────────────────────────────────────────

        const createHttpsListener = args.acmCertificateArn !== undefined;

        const httpListener = new aws.lb.Listener("http", {
            defaultActions: [{
                redirect: createHttpsListener ? {
                    port: "443",
                    protocol: "HTTPS",
                    statusCode: "HTTP_301",
                } : undefined,
                type: createHttpsListener ? "redirect" : "forward",
                targetGroupArn: createHttpsListener ? undefined : targetGroupArn,
            }],
            loadBalancerArn: appAlb.arn,
            port: 80,
            protocol: "HTTP",
        }, { parent: this });

        const listenerArns: pulumi.Output<string>[] = [httpListener.arn];
        const listenerResources: pulumi.Resource[] = [httpListener];

        if (createHttpsListener) {
            const httpsDefaultActions = createDefaultTg && targetGroupArn
                ? [{ type: "forward" as const, targetGroupArn }]
                : [{
                    type: "fixed-response" as const,
                    fixedResponse: {
                        contentType: "text/plain",
                        messageBody: "Not Found",
                        statusCode: "404",
                    },
                }];

            const httpsListener = new aws.lb.Listener("https-0", {
                loadBalancerArn: appAlb.arn,
                port: 443,
                protocol: "HTTPS",
                sslPolicy: "ELBSecurityPolicy-TLS13-1-2-2021-06",
                certificateArn: args.acmCertificateArn!,
                defaultActions: httpsDefaultActions,
            }, { parent: this });
            listenerArns.push(httpsListener.arn);
            listenerResources.push(httpsListener);
        }

        // ── WAF ───────────────────────────────────────────────────────────────

        if (args.enableWaf) {
            const appWebAcl = new aws.wafv2.WebAcl("app", {
                name: `${namePrefix}-waf`,
                scope: "REGIONAL",
                defaultAction: { allow: {} },
                rules: [
                    {
                        name: "AWSManagedRulesAmazonIpReputationList",
                        priority: 10,
                        overrideAction: { none: {} },
                        statement: {
                            managedRuleGroupStatement: {
                                name: "AWSManagedRulesAmazonIpReputationList",
                                vendorName: "AWS",
                            },
                        },
                        visibilityConfig: {
                            cloudwatchMetricsEnabled: true,
                            metricName: `${namePrefix}-ip-reputation`,
                            sampledRequestsEnabled: true,
                        },
                    },
                    {
                        name: "AWSManagedRulesCommonRuleSet",
                        priority: 20,
                        overrideAction: { none: {} },
                        statement: {
                            managedRuleGroupStatement: {
                                name: "AWSManagedRulesCommonRuleSet",
                                vendorName: "AWS",
                            },
                        },
                        visibilityConfig: {
                            cloudwatchMetricsEnabled: true,
                            metricName: `${namePrefix}-common-rules`,
                            sampledRequestsEnabled: true,
                        },
                    },
                    {
                        name: "AWSManagedRulesKnownBadInputsRuleSet",
                        priority: 30,
                        overrideAction: { none: {} },
                        statement: {
                            managedRuleGroupStatement: {
                                name: "AWSManagedRulesKnownBadInputsRuleSet",
                                vendorName: "AWS",
                            },
                        },
                        visibilityConfig: {
                            cloudwatchMetricsEnabled: true,
                            metricName: `${namePrefix}-bad-inputs`,
                            sampledRequestsEnabled: true,
                        },
                    },
                    {
                        name: "RateLimitByIp",
                        priority: 40,
                        action: { block: {} },
                        statement: {
                            rateBasedStatement: {
                                aggregateKeyType: "IP",
                                limit: args.wafRateLimit,
                            },
                        },
                        visibilityConfig: {
                            cloudwatchMetricsEnabled: true,
                            metricName: `${namePrefix}-rate-limit`,
                            sampledRequestsEnabled: true,
                        },
                    },
                ],
                visibilityConfig: {
                    cloudwatchMetricsEnabled: true,
                    metricName: `${namePrefix}-waf`,
                    sampledRequestsEnabled: true,
                },
                tags: commonTags,
            }, { parent: this });

            new aws.wafv2.WebAclAssociation("app", {
                resourceArn: appAlb.arn,
                webAclArn: appWebAcl.arn,
            }, { parent: this });
        }

        // ── Expose outputs ────────────────────────────────────────────────────

        this.albArn = appAlb.arn;
        this.albArnSuffix = appAlb.arnSuffix;
        this.albDnsName = appAlb.dnsName;
        this.albZoneId = appAlb.zoneId;
        this.targetGroupArn = targetGroupArn;
        this.listenerArns = listenerArns;
        this.listenerResources = listenerResources;

        this.registerOutputs({
            albArn: this.albArn,
            albArnSuffix: this.albArnSuffix,
            albDnsName: this.albDnsName,
            albZoneId: this.albZoneId,
            targetGroupArn: this.targetGroupArn,
            listenerArns: this.listenerArns,
        });
    }
}
