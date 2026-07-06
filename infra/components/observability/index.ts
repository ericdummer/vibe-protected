import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import { StackContext } from "../context";

export interface ObservabilityArgs {
    ecsClusterName: pulumi.Input<string>;
    ecsServiceName: pulumi.Input<string>;
    albArnSuffix: pulumi.Input<string>;
    alarmActions: pulumi.Input<string>[];
    cpuAlarmThreshold?: number;   // default 85
    alb5xxThreshold?: number;     // default 10
}

export class ObservabilityComponent extends pulumi.ComponentResource {
    constructor(name: string, ctx: StackContext, args: ObservabilityArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:ObservabilityComponent", name, {}, opts);

        const { namePrefix, commonTags } = ctx;
        const cpuThreshold = args.cpuAlarmThreshold ?? 85;
        const alb5xxThreshold = args.alb5xxThreshold ?? 10;

        // ── ECS CPU High Alarm ────────────────────────────────────────────────

        new aws.cloudwatch.MetricAlarm("ecs_cpu_high", {
            name: `${namePrefix}-ecs-cpu-high`,
            alarmDescription: "High CPU utilization across the ECS service.",
            namespace: "AWS/ECS",
            metricName: "CPUUtilization",
            statistic: "Average",
            period: 60,
            evaluationPeriods: 2,
            threshold: cpuThreshold,
            comparisonOperator: "GreaterThanThreshold",
            alarmActions: args.alarmActions,
            okActions: args.alarmActions,
            dimensions: {
                ClusterName: args.ecsClusterName,
                ServiceName: args.ecsServiceName,
            },
            tags: commonTags,
        }, { parent: this });

        // ── ALB 5XX High Alarm ────────────────────────────────────────────────

        new aws.cloudwatch.MetricAlarm("alb_5xx_high", {
            name: `${namePrefix}-alb-5xx-high`,
            alarmDescription: "Elevated ALB 5XX responses.",
            namespace: "AWS/ApplicationELB",
            metricName: "HTTPCode_ELB_5XX_Count",
            statistic: "Sum",
            period: 60,
            evaluationPeriods: 1,
            threshold: alb5xxThreshold,
            comparisonOperator: "GreaterThanThreshold",
            alarmActions: args.alarmActions,
            okActions: args.alarmActions,
            dimensions: { LoadBalancer: args.albArnSuffix },
            tags: commonTags,
        }, { parent: this });

        this.registerOutputs({});
    }
}
