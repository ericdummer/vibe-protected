import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import { StackContext } from "../context";

export interface NetworkArgs {
    vpcCidr: string;
    allowedIngressCidrs: string[];
    dbPort: number;
    redshiftPort: number;
    containerPort: number;
    frontendContainerPort?: number; // defaults to 3000; used to open ALB egress for frontend ECS services
    ecsLaunchType: string; // "EC2" or "FARGATE"
    enableRedshift: boolean; // when false, skips Redshift SG and VPC endpoint entirely
    useContainerDb?: boolean; // when true: adds 5432 ingress on sgEcsInstances from sgEcsTasks for host-port Postgres
    useNat?: boolean; // when true (stage only): provisions fck-nat instead of interface VPC endpoints
}

export class NetworkComponent extends pulumi.ComponentResource {
    public readonly vpcId: pulumi.Output<string>;
    public readonly vpcCidrBlock: pulumi.Output<string>;
    public readonly publicSubnetIds: [pulumi.Output<string>, pulumi.Output<string>];
    public readonly privateSubnetIds: pulumi.Output<string>[];
    public readonly privateRtbId: pulumi.Output<string>;
    public readonly sgAlbId: pulumi.Output<string>;
    public readonly sgEcsTasksId: pulumi.Output<string>;
    public readonly sgEcsInstancesId: pulumi.Output<string> | undefined;
    public readonly sgDbId: pulumi.Output<string>;
    public readonly sgRedshiftId: pulumi.Output<string | undefined>;
    public readonly sgVpcEndpointsId: pulumi.Output<string>;

    constructor(name: string, ctx: StackContext, args: NetworkArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:NetworkComponent", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;
        const useEc2 = args.ecsLaunchType.toUpperCase() === "EC2";
        const useNat = args.useNat ?? false;

        // ── VPC ───────────────────────────────────────────────────────────────

        const azs = aws.getAvailabilityZonesOutput({ state: "available" });

        const vpc = new aws.ec2.Vpc("vpc", {
            cidrBlock: args.vpcCidr,
            enableDnsHostnames: true,
            enableDnsSupport: true,
            tags: { ...commonTags, name: namePrefix },
        }, { parent: this });

        // Make the default SG inert (no ingress or egress rules).
        new aws.ec2.DefaultSecurityGroup("default", {
            vpcId: vpc.id,
            ingress: [],
            egress: [],
        }, { parent: this });

        const igw = new aws.ec2.InternetGateway("igw", {
            vpcId: vpc.id,
            tags: { ...commonTags, name: `${namePrefix}-igw` },
        }, { parent: this });

        // Public subnets — two AZs, attached to Internet Gateway.
        const publicSubnetA = new aws.ec2.Subnet("public-a", {
            vpcId: vpc.id,
            cidrBlock: "10.0.1.0/24",
            availabilityZone: azs.names[0],
            mapPublicIpOnLaunch: true,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-public-a`, Type: "public" }],
            }).apply(r => r.result),
        }, { parent: this });

        const publicSubnetB = new aws.ec2.Subnet("public-b", {
            vpcId: vpc.id,
            cidrBlock: "10.0.2.0/24",
            availabilityZone: azs.names[1],
            mapPublicIpOnLaunch: true,
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-public-b`, Type: "public" }],
            }).apply(r => r.result),
        }, { parent: this });

        // Private subnets — no NAT Gateway; AWS services reached via VPC endpoints.
        const privateSubnetA = new aws.ec2.Subnet("private-a", {
            vpcId: vpc.id,
            cidrBlock: "10.0.101.0/24",
            availabilityZone: azs.names[0],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-private-a`, Type: "private" }],
            }).apply(r => r.result),
        }, { parent: this });

        const privateSubnetB = new aws.ec2.Subnet("private-b", {
            vpcId: vpc.id,
            cidrBlock: "10.0.102.0/24",
            availabilityZone: azs.names[1],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-private-b`, Type: "private" }],
            }).apply(r => r.result),
        }, { parent: this });

        const privateSubnetC = new aws.ec2.Subnet("private-c", {
            vpcId: vpc.id,
            cidrBlock: "10.0.103.0/24",
            availabilityZone: azs.names[2],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-private-c`, Type: "private" }],
            }).apply(r => r.result),
        }, { parent: this });

        // Public route table — default route to IGW.
        const publicRtb = new aws.ec2.RouteTable("public-rtb", {
            vpcId: vpc.id,
            routes: [{ cidrBlock: "0.0.0.0/0", gatewayId: igw.id }],
            tags: { ...commonTags, name: `${namePrefix}-public-rtb` },
        }, { parent: this });

        new aws.ec2.RouteTableAssociation("public-rta-a", {
            subnetId: publicSubnetA.id,
            routeTableId: publicRtb.id,
        }, { parent: this });

        new aws.ec2.RouteTableAssociation("public-rta-b", {
            subnetId: publicSubnetB.id,
            routeTableId: publicRtb.id,
        }, { parent: this });

        // Private route table — no default route; traffic stays inside VPC or uses endpoints.
        const privateRtb = new aws.ec2.RouteTable("private-rtb", {
            vpcId: vpc.id,
            tags: { ...commonTags, name: `${namePrefix}-private-rtb` },
        }, { parent: this });

        new aws.ec2.RouteTableAssociation("private-rta-a", {
            subnetId: privateSubnetA.id,
            routeTableId: privateRtb.id,
        }, { parent: this });

        new aws.ec2.RouteTableAssociation("private-rta-b", {
            subnetId: privateSubnetB.id,
            routeTableId: privateRtb.id,
        }, { parent: this });

        new aws.ec2.RouteTableAssociation("private-rta-c", {
            subnetId: privateSubnetC.id,
            routeTableId: privateRtb.id,
        }, { parent: this });

        // ── VPC Flow Logs → CloudWatch ────────────────────────────────────────

        const flowLogGroup = new aws.cloudwatch.LogGroup("vpc-flow-logs", {
            name: `/${namePrefix}/vpc-flow-logs`,
            retentionInDays: 90,
            tags: commonTags,
        }, { parent: this });

        const flowLogsAssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["vpc-flow-logs.amazonaws.com"] }],
            }],
        });

        const flowLogsRole = new aws.iam.Role("vpc-flow-logs", {
            name: `${namePrefix}-vpc-flow-logs`,
            assumeRolePolicy: flowLogsAssumeRole.apply(d => d.json),
            tags: commonTags,
        }, { parent: this });

        const flowLogsRolePolicy = new aws.iam.RolePolicy("vpc-flow-logs", {
            name: "VpcFlowLogsPolicy",
            role: flowLogsRole.id,
            policy: JSON.stringify({
                Version: "2012-10-17",
                Statement: [{
                    Effect: "Allow",
                    Action: [
                        "logs:CreateLogGroup",
                        "logs:CreateLogStream",
                        "logs:PutLogEvents",
                        "logs:DescribeLogGroups",
                        "logs:DescribeLogStreams",
                    ],
                    Resource: "*",
                }],
            }),
        }, { parent: this });

        new aws.ec2.FlowLog("vpc", {
            vpcId: vpc.id,
            trafficType: "ALL",
            logDestinationType: "cloud-watch-logs",
            logDestination: flowLogGroup.arn,
            iamRoleArn: flowLogsRole.arn,
            tags: commonTags,
        }, { parent: this, dependsOn: [flowLogsRolePolicy] });

        // S3 managed prefix list — used in SG rules so ECR image layers can reach S3.
        const s3PrefixList = aws.ec2.getManagedPrefixListOutput({
            name: `com.amazonaws.${awsRegion}.s3`,
        });

        // ── Security Groups ───────────────────────────────────────────────────

        const sgAlb = new aws.ec2.SecurityGroup("alb", {
            name: `${namePrefix}-alb-sg`,
            description: "Ingress to the public application load balancer.",
            vpcId: vpc.id,
            ingress: [
                {
                    description: "HTTP ingress",
                    fromPort: 80,
                    toPort: 80,
                    protocol: "tcp",
                    cidrBlocks: args.allowedIngressCidrs,
                },
                {
                    description: "HTTPS ingress",
                    fromPort: 443,
                    toPort: 443,
                    protocol: "tcp",
                    cidrBlocks: args.allowedIngressCidrs,
                },
            ],
            egress: [
                {
                    description: "Allow ALB egress to backend target port.",
                    fromPort: args.containerPort,
                    toPort: args.containerPort,
                    protocol: "tcp",
                    cidrBlocks: [vpc.cidrBlock],
                },
                {
                    description: "Allow ALB egress to frontend target port.",
                    fromPort: args.frontendContainerPort ?? 3000,
                    toPort: args.frontendContainerPort ?? 3000,
                    protocol: "tcp",
                    cidrBlocks: [vpc.cidrBlock],
                },
            ],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-alb-sg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        const sgEcsTasks = new aws.ec2.SecurityGroup("ecs_tasks", {
            name: `${namePrefix}-ecs-tasks-sg`,
            description: "Traffic from the ALB to ECS tasks.",
            vpcId: vpc.id,
            ingress: [{
                description: "ALB to ECS tasks",
                fromPort: args.containerPort,
                toPort: args.containerPort,
                protocol: "tcp",
                securityGroups: [sgAlb.id],
            }],
            egress: [
                // useNat: single open-internet rule; VPC endpoints: scope to VPC CIDR + S3 prefix list.
                ...(useNat ? [{
                    description: "Allow ECS tasks to reach HTTPS endpoints via NAT.",
                    fromPort: 443,
                    toPort: 443,
                    protocol: "tcp" as const,
                    cidrBlocks: ["0.0.0.0/0"],
                }] : [
                    {
                        description: "Allow ECS tasks to reach HTTPS endpoints (VPC endpoints).",
                        fromPort: 443,
                        toPort: 443,
                        protocol: "tcp" as const,
                        cidrBlocks: [vpc.cidrBlock],
                    },
                    {
                        description: "Allow ECS tasks to pull ECR image layers from S3.",
                        fromPort: 443,
                        toPort: 443,
                        protocol: "tcp" as const,
                        prefixListIds: [s3PrefixList.apply(s3 => s3.id)],
                    },
                ]),
                {
                    description: "Allow ECS tasks to resolve DNS over UDP.",
                    fromPort: 53,
                    toPort: 53,
                    protocol: "udp",
                    cidrBlocks: [vpc.cidrBlock],
                },
                {
                    description: "Allow ECS tasks to resolve DNS over TCP.",
                    fromPort: 53,
                    toPort: 53,
                    protocol: "tcp",
                    cidrBlocks: [vpc.cidrBlock],
                },
                {
                    description: "Allow ECS tasks to connect to PostgreSQL.",
                    fromPort: args.dbPort,
                    toPort: args.dbPort,
                    protocol: "tcp",
                    cidrBlocks: [vpc.cidrBlock],
                },
                ...(args.enableRedshift ? [{
                    description: "Allow ECS tasks to connect to Redshift.",
                    fromPort: args.redshiftPort,
                    toPort: args.redshiftPort,
                    protocol: "tcp" as const,
                    cidrBlocks: [vpc.cidrBlock],
                }] : []),
            ],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-ecs-tasks-sg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        let sgEcsInstances: aws.ec2.SecurityGroup | undefined;
        if (useEc2) {
            sgEcsInstances = new aws.ec2.SecurityGroup("ecs_instances-0", {
                name: `${namePrefix}-ecs-instances-sg`,
                description: "Outbound access for ECS container instances.",
                vpcId: vpc.id,
                egress: [
                    // useNat: single open-internet rule; VPC endpoints: scope to VPC CIDR + S3 prefix list.
                    ...(useNat ? [{
                        description: "Allow ECS instances to reach HTTPS endpoints via NAT.",
                        fromPort: 443,
                        toPort: 443,
                        protocol: "tcp" as const,
                        cidrBlocks: ["0.0.0.0/0"],
                    }] : [
                        {
                            description: "Allow ECS instances to reach HTTPS endpoints (VPC endpoints).",
                            fromPort: 443,
                            toPort: 443,
                            protocol: "tcp" as const,
                            cidrBlocks: [vpc.cidrBlock],
                        },
                        {
                            description: "Allow ECS instances to pull ECR image layers from S3.",
                            fromPort: 443,
                            toPort: 443,
                            protocol: "tcp" as const,
                            prefixListIds: [s3PrefixList.apply(s3 => s3.id)],
                        },
                    ]),
                    {
                        description: "Allow ECS instances to resolve DNS over UDP.",
                        fromPort: 53,
                        toPort: 53,
                        protocol: "udp",
                        cidrBlocks: [vpc.cidrBlock],
                    },
                    {
                        description: "Allow ECS instances to resolve DNS over TCP.",
                        fromPort: 53,
                        toPort: 53,
                        protocol: "tcp",
                        cidrBlocks: [vpc.cidrBlock],
                    },
                ],
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-ecs-instances-sg` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            // Allow ECS tasks to reach the Postgres container on the host's fixed port (bridge mode).
            // Only needed when a container DB is running on the EC2 host (useContainerDb: true).
            if (args.useContainerDb) {
                new aws.ec2.SecurityGroupRule("container_db_from_tasks", {
                    type: "ingress",
                    fromPort: args.dbPort,
                    toPort: args.dbPort,
                    protocol: "tcp",
                    sourceSecurityGroupId: sgEcsTasks.id,
                    securityGroupId: sgEcsInstances!.id,
                    description: "Container Postgres from ECS tasks (host-port bridge)",
                }, { parent: this });
            }
        }

        const sgDb = new aws.ec2.SecurityGroup("db", {
            name: `${namePrefix}-db-sg`,
            description: "PostgreSQL access from ECS tasks.",
            vpcId: vpc.id,
            ingress: [{
                description: "PostgreSQL from ECS tasks",
                fromPort: args.dbPort,
                toPort: args.dbPort,
                protocol: "tcp",
                securityGroups: [sgEcsTasks.id],
            }],
            egress: [{
                description: "Allow database egress for managed service operations over HTTPS.",
                fromPort: 443,
                toPort: 443,
                protocol: "tcp",
                cidrBlocks: [vpc.cidrBlock],
            }],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-db-sg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        // Always created even when useNat: true — downstream stacks consume sgVpcEndpointsId
        // via StackReference and would break on undefined without a coordinated multi-stack deploy.
        const sgVpcEndpoints = new aws.ec2.SecurityGroup("vpc_endpoints", {
            name: `${namePrefix}-vpc-endpoints-sg`,
            description: "Allow HTTPS from ECS to VPC Interface Endpoints.",
            vpcId: vpc.id,
            ingress: [
                {
                    description: "HTTPS from ECS tasks and instances",
                    fromPort: 443,
                    toPort: 443,
                    protocol: "tcp",
                    securityGroups: std.concatOutput({
                        input: [
                            [sgEcsTasks.id],
                            useEc2 && sgEcsInstances ? [sgEcsInstances.id] : [],
                        ],
                    }).apply(invoke => invoke.result),
                },
                {
                    description: "HTTPS from any resource in the VPC (e.g. public-subnet Fargate tasks)",
                    fromPort: 443,
                    toPort: 443,
                    protocol: "tcp",
                    cidrBlocks: [args.vpcCidr],
                },
            ],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-vpc-endpoints-sg` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        let sgRedshift: aws.ec2.SecurityGroup | undefined;
        if (args.enableRedshift) {
            sgRedshift = new aws.ec2.SecurityGroup("redshift", {
                name: `${namePrefix}-redshift-sg`,
                description: "Redshift access from ECS tasks.",
                vpcId: vpc.id,
                ingress: [{
                    description: "Redshift from ECS tasks",
                    fromPort: args.redshiftPort,
                    toPort: args.redshiftPort,
                    protocol: "tcp",
                    securityGroups: [sgEcsTasks.id],
                }],
                egress: [{
                    description: "Allow Redshift egress for managed service operations over HTTPS.",
                    fromPort: 443,
                    toPort: 443,
                    protocol: "tcp",
                    cidrBlocks: [vpc.cidrBlock],
                }],
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-redshift-sg` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });
        }

        // ── VPC Endpoints / NAT ───────────────────────────────────────────────
        // useNat: true (stage)  → fck-nat EC2 instance replaces interface endpoints
        // useNat: false (prod)  → full interface VPC endpoint set, no NAT gateway
        // S3 Gateway endpoint is always created (free, both envs).

        const privateSubnetIdsList = [privateSubnetA.id, privateSubnetB.id, privateSubnetC.id];

        if (!useNat) {
            new aws.ec2.VpcEndpoint("secretsmanager", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.secretsmanager`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-secretsmanager-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            // Cognito IdP — needed by ECS tasks that call AdminGetUser / AdminCreateUser
            // (e.g. the seed task). Without this, cognito-idp API calls hang in private
            // subnets that have no NAT gateway.
            new aws.ec2.VpcEndpoint("cognito_idp", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.cognito-idp`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-cognito-idp-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            new aws.ec2.VpcEndpoint("cloudwatch_logs", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.logs`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-logs-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            new aws.ec2.VpcEndpoint("ecr_api", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.ecr.api`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-ecr-api-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            new aws.ec2.VpcEndpoint("ecr_dkr", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.ecr.dkr`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-ecr-dkr-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            if (useEc2) {
                new aws.ec2.VpcEndpoint("ecs", {
                    vpcId: vpc.id,
                    serviceName: `com.amazonaws.${awsRegion}.ecs`,
                    vpcEndpointType: "Interface",
                    subnetIds: privateSubnetIdsList,
                    securityGroupIds: [sgVpcEndpoints.id],
                    privateDnsEnabled: true,
                    tags: std.mergeOutput({
                        input: [commonTags, { name: `${namePrefix}-ecs-endpoint` }],
                    }).apply(invoke => invoke.result),
                }, { parent: this });

                new aws.ec2.VpcEndpoint("ecs_agent", {
                    vpcId: vpc.id,
                    serviceName: `com.amazonaws.${awsRegion}.ecs-agent`,
                    vpcEndpointType: "Interface",
                    subnetIds: privateSubnetIdsList,
                    securityGroupIds: [sgVpcEndpoints.id],
                    privateDnsEnabled: true,
                    tags: std.mergeOutput({
                        input: [commonTags, { name: `${namePrefix}-ecs-agent-endpoint` }],
                    }).apply(invoke => invoke.result),
                }, { parent: this });

                new aws.ec2.VpcEndpoint("ecs_telemetry", {
                    vpcId: vpc.id,
                    serviceName: `com.amazonaws.${awsRegion}.ecs-telemetry`,
                    vpcEndpointType: "Interface",
                    subnetIds: privateSubnetIdsList,
                    securityGroupIds: [sgVpcEndpoints.id],
                    privateDnsEnabled: true,
                    tags: std.mergeOutput({
                        input: [commonTags, { name: `${namePrefix}-ecs-telemetry-endpoint` }],
                    }).apply(invoke => invoke.result),
                }, { parent: this });
            }

            if (args.enableRedshift) {
                new aws.ec2.VpcEndpoint("redshift_serverless", {
                    vpcId: vpc.id,
                    serviceName: `com.amazonaws.${awsRegion}.redshift-serverless`,
                    vpcEndpointType: "Interface",
                    subnetIds: privateSubnetIdsList,
                    securityGroupIds: [sgVpcEndpoints.id],
                    privateDnsEnabled: true,
                    tags: std.mergeOutput({
                        input: [commonTags, { name: `${namePrefix}-redshift-serverless-endpoint` }],
                    }).apply(invoke => invoke.result),
                }, { parent: this });
            }

            new aws.ec2.VpcEndpoint("events", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.events`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-events-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            new aws.ec2.VpcEndpoint("sqs", {
                vpcId: vpc.id,
                serviceName: `com.amazonaws.${awsRegion}.sqs`,
                vpcEndpointType: "Interface",
                subnetIds: privateSubnetIdsList,
                securityGroupIds: [sgVpcEndpoints.id],
                privateDnsEnabled: true,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-sqs-endpoint` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });
        }

        // S3 Gateway endpoint — free, always present regardless of useNat.
        // Route table association means S3 traffic never hits the NAT instance even
        // when useNat: true; the more-specific prefix-list routes win over 0.0.0.0/0.
        new aws.ec2.VpcEndpoint("s3", {
            vpcId: vpc.id,
            serviceName: `com.amazonaws.${awsRegion}.s3`,
            vpcEndpointType: "Gateway",
            routeTableIds: [privateRtb.id],
            tags: std.mergeOutput({
                input: [commonTags, { name: `${namePrefix}-s3-endpoint` }],
            }).apply(invoke => invoke.result),
        }, { parent: this });

        // ── fck-nat (stage only, useNat: true) ────────────────────────────────
        // Single t4g.nano Graviton instance in publicSubnetA acts as a NAT for all
        // private subnets. sourceDestCheck must be false for NAT forwarding to work.

        if (useNat) {
            // AMI published by the fck-nat project — resolves the latest available arm64 release
            // at deploy time via name filter. Owner 568608671756 is the fck-nat project publisher;
            // verify at https://github.com/AndrewGuenther/fck-nat/releases if this ever fails.
            const fckNatAmi = aws.ec2.getAmiOutput({
                mostRecent: true,
                owners: ["568608671756"],
                filters: [
                    { name: "name", values: ["fck-nat-al2023-*-arm64*"] },
                    { name: "state", values: ["available"] },
                ],
            });

            const sgFckNat = new aws.ec2.SecurityGroup("fck_nat", {
                name: `${namePrefix}-fck-nat-sg`,
                description: "fck-nat NAT instance: ingress from VPC, egress to internet.",
                vpcId: vpc.id,
                ingress: [{
                    description: "All traffic from private subnets (NAT forwarding)",
                    fromPort: 0,
                    toPort: 0,
                    protocol: "-1",
                    cidrBlocks: [args.vpcCidr],
                }],
                egress: [{
                    description: "All traffic to internet",
                    fromPort: 0,
                    toPort: 0,
                    protocol: "-1",
                    cidrBlocks: ["0.0.0.0/0"],
                }],
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-fck-nat-sg` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            const fckNatInstance = new aws.ec2.Instance("fck_nat", {
                ami: fckNatAmi.id,
                instanceType: "t4g.nano",
                subnetId: publicSubnetA.id,
                vpcSecurityGroupIds: [sgFckNat.id],
                sourceDestCheck: false,
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-fck-nat` }],
                }).apply(invoke => invoke.result),
            }, { parent: this });

            // Default route in private route table → fck-nat ENI.
            new aws.ec2.Route("private_nat", {
                routeTableId: privateRtb.id,
                destinationCidrBlock: "0.0.0.0/0",
                networkInterfaceId: fckNatInstance.primaryNetworkInterfaceId,
            }, { parent: this });
        }

        // ── Expose outputs ────────────────────────────────────────────────────

        this.vpcId = vpc.id;
        this.vpcCidrBlock = vpc.cidrBlock;
        this.publicSubnetIds = [publicSubnetA.id, publicSubnetB.id];
        this.privateSubnetIds = [privateSubnetA.id, privateSubnetB.id, privateSubnetC.id];
        this.privateRtbId = privateRtb.id;
        this.sgAlbId = sgAlb.id;
        this.sgEcsTasksId = sgEcsTasks.id;
        this.sgEcsInstancesId = sgEcsInstances?.id;
        this.sgDbId = sgDb.id;
        this.sgRedshiftId = sgRedshift ? sgRedshift.id : pulumi.output<string | undefined>(undefined);
        this.sgVpcEndpointsId = sgVpcEndpoints.id;

        this.registerOutputs({
            vpcId: this.vpcId,
            vpcCidrBlock: this.vpcCidrBlock,
            publicSubnetIds: this.publicSubnetIds,
            privateSubnetIds: this.privateSubnetIds,
            privateRtbId: this.privateRtbId,
            sgAlbId: this.sgAlbId,
            sgEcsTasksId: this.sgEcsTasksId,
            sgEcsInstancesId: this.sgEcsInstancesId,
            sgDbId: this.sgDbId,
            sgRedshiftId: this.sgRedshiftId,
            sgVpcEndpointsId: this.sgVpcEndpointsId,
        });
    }
}
