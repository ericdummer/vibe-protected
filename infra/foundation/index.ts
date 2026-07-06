import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as std from "@pulumi/std";
import * as path from "path";
import { makeContext } from "../components/context";
import { NetworkComponent } from "../components/network";
import { DatabaseComponent } from "../components/database";
import { ContainerDatabaseComponent } from "../components/container-database";
import { CognitoComponent } from "../components/cognito";
import { IngressComponent } from "../components/ingress";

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

    // VPC networking
    const vpcCidr = config.get("vpcCidr") || "10.0.0.0/16";
    const allowedIngressCidrs = config.getObject<Array<string>>("allowedIngressCidrs") || ["0.0.0.0/0"];
    const redshiftPort = config.getNumber("redshiftPort") || 5439;
    const containerPort = config.getNumber("containerPort") || 8000;

    // ECS cluster config
    const ecsLaunchType = config.get("ecsLaunchType") || "EC2";
    const ecsClusterName = normalizeOptionalString(config.get("ecsClusterName"));
    const enableContainerInsights = config.getBoolean("enableContainerInsights") ?? true;
    const ec2InstanceType = config.get("ec2InstanceType") || "t3.small";
    const ec2MarketType = config.get("ec2MarketType") || "on-demand";
    const ec2DesiredCapacity = config.getNumber("ec2DesiredCapacity") || 1;
    const ec2MinSize = config.getNumber("ec2MinSize") || 1;
    const ec2MaxSize = config.getNumber("ec2MaxSize") || 2;
    const ecsOptimizedAmiSsmParameter = config.get("ecsOptimizedAmiSsmParameter")
        || "/aws/service/ecs/optimized-ami/amazon-linux-2023/recommended/image_id";
    const ecsInstanceRootVolumeSize = config.getNumber("ecsInstanceRootVolumeSize") || 30;
    const sshKeyName = normalizeOptionalString(config.get("sshKeyName"));
    const capacityProviderTargetCapacity = config.getNumber("capacityProviderTargetCapacity") || 100;
    const capacityProviderManagedTerminationProtection =
        config.get("capacityProviderManagedTerminationProtection") || "DISABLED";

    // Database config
    const useContainerDb = config.getBoolean("useContainerDb") ?? false;
    const useNat = config.getBoolean("useNat") ?? false;
    const dbName = config.get("dbName") || "demodb";
    const dbUsername = config.get("dbUsername") || "demoapp";
    const appDbUsername = config.get("appDbUsername") || "demoapp_app";
    const migrateDbUsername = config.get("migrateDbUsername") || "demoapp_migrate";
    const dbPort = config.getNumber("dbPort") || 5432;
    const dbEngineVersion = config.get("dbEngineVersion");
    const dbParameterGroupFamily = config.get("dbParameterGroupFamily") || "aurora-postgresql17";
    const dbServerlessMinCapacity = config.getNumber("dbServerlessMinCapacity") || 0.5;
    const dbServerlessMaxCapacity = config.getNumber("dbServerlessMaxCapacity") || 8;
    const dbBackupRetentionPeriod = config.getNumber("dbBackupRetentionPeriod") || 7;
    const dbPubliclyAccessible = config.getBoolean("dbPubliclyAccessible") || false;
    const dbDeletionProtection = config.getBoolean("dbDeletionProtection") ?? true;
    const dbSkipFinalSnapshot = config.getBoolean("dbSkipFinalSnapshot") || false;
    const dbPerformanceInsightsEnabled = config.getBoolean("dbPerformanceInsightsEnabled") || false;
    const dbUseIamAuth = config.getBoolean("dbUseIamAuth") ?? true;
    const dbEnableCloudwatchLogs = config.getBoolean("dbEnableCloudwatchLogs") ?? true;
    const dbSecretRecoveryWindowInDays = config.getNumber("dbSecretRecoveryWindowInDays") ?? 7;
    const breakglassAllowedPrincipalArns = config.getObject<Array<string>>("breakglassAllowedPrincipalArns") || [];
    const enableRedshift = config.getBoolean("enableRedshift") ?? false;
    const redshiftDatabaseName = config.get("redshiftDatabaseName") || "analytics";
    const redshiftAdminUsername = config.get("redshiftAdminUsername") || "adminuser";
    const redshiftReaderUsername = config.get("redshiftReaderUsername") || "report_reader";
    const redshiftWorkgroupBaseCapacity = config.getNumber("redshiftWorkgroupBaseCapacity") || 8;
    const redshiftWorkgroupMaxCapacity = config.getNumber("redshiftWorkgroupMaxCapacity") || redshiftWorkgroupBaseCapacity;
    const redshiftPubliclyAccessible = config.getBoolean("redshiftPubliclyAccessible") ?? false;
    const redshiftReportingSchema = config.get("redshiftReportingSchema") || "reporting";
    const redshiftSmokeTestView = config.get("redshiftSmokeTestView") || "redshift_smoke_test";
    const redshiftExcludedTables = config.getObject<string[]>("redshiftExcludedTables") || ["alembic_version"];

    const albIdleTimeoutSeconds = config.getNumber("albIdleTimeoutSeconds") ?? 60;

    // ALB / WAF
    const albEnableDeletionProtection = config.getBoolean("albEnableDeletionProtection") || false;
    const enableWaf = config.getBoolean("enableWaf") ?? true;
    const wafRateLimit = config.getNumber("wafRateLimit") || 1000;

    // ACM certificates (pre-created by bootstrap)
    const acmCertificateArn = normalizeOptionalString(config.get("acmCertificateArn"));
    const appAcmCertificateArn = normalizeOptionalString(config.get("appAcmCertificateArn"));
    const wwwAcmCertificateArn = normalizeOptionalString(config.get("wwwAcmCertificateArn"));
    const authSecretArn = normalizeOptionalString(config.get("authSecretArn"));

    // Email sender config
    const emailProvider = config.get("emailProvider") || "mailpit";
    const smtpHost = config.get("smtpHost") || "";
    const smtpPort = config.get("smtpPort") || "1025";
    const emailFromAddress = config.get("emailFromAddress") || "";

    const cognitoOnly = config.getBoolean("cognitoOnly") ?? false;

    const namePrefix = `${projectName}-${environment}`;
    const clusterName = ecsClusterName ?? `${namePrefix}-cluster`;

    // ── StackContext ──────────────────────────────────────────────────────────

    const ctx = makeContext(projectName, environment, awsRegion, tags);
    const { commonTags } = ctx;

    // ── cognitoOnly shortcut (dev) ────────────────────────────────────────────

    if (cognitoOnly) {
        const cognito = new CognitoComponent("cognito", ctx, {
            passwordMinLength: config.getNumber("cognitoPasswordMinLength") ?? 8,
            passwordRequireUppercase: config.getBoolean("cognitoPasswordRequireUppercase") ?? true,
            passwordRequireLowercase: config.getBoolean("cognitoPasswordRequireLowercase") ?? true,
            passwordRequireNumbers: config.getBoolean("cognitoPasswordRequireNumbers") ?? true,
            passwordRequireSymbols: config.getBoolean("cognitoPasswordRequireSymbols") ?? false,
            secretRecoveryWindowInDays: config.getNumber("cognitoSecretRecoveryWindowInDays") ?? 7,
        });

        return {
            cognitoUserPoolId: cognito.userPoolId,
            cognitoAppClientId: cognito.appClientId,
            cognitoSecretArn: cognito.cognitoSecretArn,
        };
    }

    // ── Network ───────────────────────────────────────────────────────────────

    const network = new NetworkComponent("network", ctx, {
        vpcCidr,
        allowedIngressCidrs,
        dbPort,
        redshiftPort,
        containerPort,
        ecsLaunchType,
        enableRedshift,
        useContainerDb,
        useNat,
    });

    // ── Database ──────────────────────────────────────────────────────────────
    // useContainerDb: true  → ephemeral postgres:17-alpine on ECS (provisioned after ECS cluster below)
    // useContainerDb: false → Aurora Serverless v2 (provisioned here)

    let database: DatabaseComponent | undefined;
    let containerDatabase: ContainerDatabaseComponent | undefined;

    if (!useContainerDb) {
        database = new DatabaseComponent("database", ctx, {
            network: {
                vpcId: network.vpcId,
                privateSubnetIds: network.privateSubnetIds,
                sgDbId: network.sgDbId,
                sgRedshiftId: network.sgRedshiftId,
                sgVpcEndpointsId: network.sgVpcEndpointsId,
            },
            dbName,
            dbUsername,
            appDbUsername,
            migrateDbUsername,
            dbPort,
            dbEngineVersion,
            dbParameterGroupFamily,
            dbServerlessMinCapacity,
            dbServerlessMaxCapacity,
            dbBackupRetentionPeriod,
            dbPubliclyAccessible,
            dbDeletionProtection,
            dbSkipFinalSnapshot,
            dbPerformanceInsightsEnabled,
            dbUseIamAuth,
            dbEnableCloudwatchLogs,
            dbSecretRecoveryWindowInDays,
            breakglassAllowedPrincipalArns,
            enableRedshift,
            redshiftPort,
            redshiftDatabaseName,
            redshiftAdminUsername,
            redshiftReaderUsername,
            redshiftWorkgroupBaseCapacity,
            redshiftWorkgroupMaxCapacity,
            redshiftPubliclyAccessible,
            redshiftReportingSchema,
            redshiftSmokeTestView,
            redshiftExcludedTables,
        });
    }

    // ── Cognito Email Sender — KMS key + IAM role + Lambda ───────────────────

    const callerIdentity = await aws.getCallerIdentity({});

    const cognitoEmailSenderAssumeRole = aws.iam.getPolicyDocumentOutput({
        statements: [{
            actions: ["sts:AssumeRole"],
            principals: [{ type: "Service", identifiers: ["lambda.amazonaws.com"] }],
        }],
    });

    const cognitoEmailSenderRole = new aws.iam.Role("cognito-email-sender-exec", {
        name: `${namePrefix}-cognito-email-sender-exec`,
        assumeRolePolicy: cognitoEmailSenderAssumeRole.apply(d => d.json),
        tags: commonTags,
    });

    new aws.iam.RolePolicyAttachment("cognito-email-sender-basic", {
        role: cognitoEmailSenderRole.name,
        policyArn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
    });

    const cognitoEmailKey = new aws.kms.Key("cognito-email-sender-key", {
        description: "Encrypts Cognito verification codes for custom email sender Lambda",
        deletionWindowInDays: 30,
        policy: pulumi.all([cognitoEmailSenderRole.arn]).apply(([roleArn]) =>
            JSON.stringify({
                Version: "2012-10-17",
                Statement: [
                    {
                        Sid: "AllowCognitoGenerate",
                        Effect: "Allow",
                        Principal: { Service: "cognito-idp.amazonaws.com" },
                        Action: "kms:GenerateDataKey",
                        Resource: "*",
                    },
                    {
                        Sid: "AllowLambdaDecrypt",
                        Effect: "Allow",
                        Principal: { AWS: roleArn },
                        Action: "kms:Decrypt",
                        Resource: "*",
                    },
                    {
                        Sid: "AllowRootAdmin",
                        Effect: "Allow",
                        Principal: { AWS: `arn:aws:iam::${callerIdentity.accountId}:root` },
                        Action: "kms:*",
                        Resource: "*",
                    },
                ],
            })
        ),
        tags: { ...commonTags, purpose: "cognito-email-sender" },
    });

    new aws.iam.RolePolicy("cognito-email-sender-kms", {
        name: "KmsDecryptPolicy",
        role: cognitoEmailSenderRole.id,
        policy: pulumi.interpolate`{
            "Version": "2012-10-17",
            "Statement": [{
                "Effect": "Allow",
                "Action": ["kms:Decrypt"],
                "Resource": "${cognitoEmailKey.arn}"
            }]
        }`,
    });

    // Layer built by deploy-stage.sh pre-step: pip install -t infra/foundation/lambda-layer/python/
    const emailSenderLayer = new aws.lambda.LayerVersion("cognito-email-sender-layer", {
        layerName: `${namePrefix}-cognito-email-sender-deps`,
        code: new pulumi.asset.FileArchive(path.join(__dirname, "lambda-layer")),
        compatibleRuntimes: ["python3.12"],
    });

    const emailSenderFn = new aws.lambda.Function("cognito-email-sender", {
        name: `${namePrefix}-cognito-email-sender`,
        runtime: "python3.12",
        handler: "cognito_email_sender.handler",
        role: cognitoEmailSenderRole.arn,
        layers: [emailSenderLayer.arn],
        code: new pulumi.asset.AssetArchive({
            "cognito_email_sender.py": new pulumi.asset.FileAsset(
                path.join(__dirname, "..", "events", "lambdas", "cognito_email_sender.py")
            ),
        }),
        environment: {
            variables: {
                KMS_KEY_ARN: cognitoEmailKey.arn,
                EMAIL_PROVIDER: emailProvider,
                SMTP_HOST: smtpHost,
                SMTP_PORT: smtpPort,
                EMAIL_FROM: emailFromAddress,
            },
        },
        tags: commonTags,
    });

    // ── Cognito ───────────────────────────────────────────────────────────────

    const cognito = new CognitoComponent("cognito", ctx, {
        passwordMinLength: config.getNumber("cognitoPasswordMinLength") ?? 8,
        passwordRequireUppercase: config.getBoolean("cognitoPasswordRequireUppercase") ?? true,
        passwordRequireLowercase: config.getBoolean("cognitoPasswordRequireLowercase") ?? true,
        passwordRequireNumbers: config.getBoolean("cognitoPasswordRequireNumbers") ?? true,
        passwordRequireSymbols: config.getBoolean("cognitoPasswordRequireSymbols") ?? false,
        secretRecoveryWindowInDays: config.getNumber("cognitoSecretRecoveryWindowInDays") ?? 7,
        customEmailSender: {
            lambdaArn: emailSenderFn.arn,
            kmsKeyId: cognitoEmailKey.arn,
        },
    });

    new aws.lambda.Permission("cognito-email-sender-invoke", {
        action: "lambda:InvokeFunction",
        function: emailSenderFn.name,
        principal: "cognito-idp.amazonaws.com",
        sourceArn: cognito.userPoolArn,
    });

    // ── ALB + Listeners (no default TG — each service adds its own) ───────────

    const ingress = new IngressComponent("ingress", ctx, {
        network: {
            vpcId: network.vpcId,
            publicSubnetIds: [network.publicSubnetIds[0], network.publicSubnetIds[1]],
            sgAlbId: network.sgAlbId,
        },
        albEnableDeletionProtection,
        albIdleTimeoutSeconds,
        enableWaf,
        wafRateLimit,
        acmCertificateArn,
        createDefaultTargetGroup: false,  // each service stack registers its own TG
    });

    // ── Service Connect Namespace ─────────────────────────────────────────────
    // HTTP namespace (required type for ECS Service Connect).
    // All services on this cluster that need to talk to each other join this
    // namespace. The namespace ARN is exported and consumed by backend/app stacks.

    const serviceConnectNamespace = new aws.servicediscovery.HttpNamespace("service-connect", {
        name: namePrefix,
        description: `ECS Service Connect namespace for ${namePrefix}`,
        tags: commonTags,
    });

    // ── ECS Cluster ───────────────────────────────────────────────────────────
    // Shared cluster — all service stacks reference this via StackReference.

    const useEc2 = ecsLaunchType.toUpperCase() === "EC2";

    const ecsCluster = new aws.ecs.Cluster("cluster", {
        name: clusterName,
        settings: [{ name: "containerInsights", value: enableContainerInsights ? "enabled" : "disabled" }],
        tags: std.mergeOutput({
            input: [commonTags, { name: clusterName }],
        }).apply(invoke => invoke.result),
    });

    // EC2 capacity providers — only when ecsLaunchType is EC2.
    let ecsCapacityProviderName: pulumi.Output<string> | undefined;
    let ecsInstanceProfileArn: pulumi.Output<string> | undefined;

    if (useEc2) {
        // ── EC2 Instance Role ────────────────────────────────────────────────

        const ec2AssumeRole = aws.iam.getPolicyDocumentOutput({
            statements: [{
                actions: ["sts:AssumeRole"],
                principals: [{ type: "Service", identifiers: ["ec2.amazonaws.com"] }],
            }],
        });

        const ecsInstanceRole = new aws.iam.Role("ecs_instance", {
            name: `${namePrefix}-ecs-instance`,
            assumeRolePolicy: ec2AssumeRole.apply(d => d.json),
            tags: commonTags,
        });

        new aws.iam.RolePolicyAttachment("ecs_instance_ecs", {
            role: ecsInstanceRole.name,
            policyArn: "arn:aws:iam::aws:policy/service-role/AmazonEC2ContainerServiceforEC2Role",
        });

        new aws.iam.RolePolicyAttachment("ecs_instance_ssm", {
            role: ecsInstanceRole.name,
            policyArn: "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
        });

        const ecsInstanceProfile = new aws.iam.InstanceProfile("ecs_instance", {
            name: `${namePrefix}-ecs-instance-profile`,
            role: ecsInstanceRole.name,
        });

        ecsInstanceProfileArn = ecsInstanceProfile.arn;

        // ── Launch Template + ASG + Capacity Provider ────────────────────────

        const ecsAmi = aws.ssm.getParameterOutput({
            name: ecsOptimizedAmiSsmParameter,
        });

        const launchTemplate = new aws.ec2.LaunchTemplate("ecs", {
            namePrefix: `${namePrefix}-ecs-`,
            imageId: ecsAmi.value,
            instanceType: ec2InstanceType,
            keyName: sshKeyName,
            iamInstanceProfile: { arn: ecsInstanceProfile.arn },
            vpcSecurityGroupIds: network.sgEcsInstancesId ? [network.sgEcsInstancesId] : [],
            blockDeviceMappings: [{
                deviceName: "/dev/xvda",
                ebs: {
                    deleteOnTermination: "true",
                    encrypted: "true",
                    volumeSize: ecsInstanceRootVolumeSize,
                    volumeType: "gp3",
                },
            }],
            metadataOptions: { httpEndpoint: "enabled", httpTokens: "required" },
            userData: std.base64encodeOutput({
                input: pulumi.interpolate`#!/bin/bash
echo ECS_CLUSTER=${ecsCluster.name} >> /etc/ecs/ecs.config
echo ECS_ENABLE_TASK_IAM_ROLE=true >> /etc/ecs/ecs.config
echo ECS_ENABLE_TASK_IAM_ROLE_NETWORK_HOST=true >> /etc/ecs/ecs.config
echo ECS_LOGLEVEL=info >> /etc/ecs/ecs.config
`,
            }).apply(invoke => invoke.result),
            tagSpecifications: [{
                resourceType: "instance",
                tags: std.mergeOutput({
                    input: [commonTags, { name: `${namePrefix}-ecs-instance` }],
                }).apply(invoke => invoke.result),
            }],
            tags: commonTags,
        });

        const asg = new aws.autoscaling.Group("ecs", {
            name: `${namePrefix}-ecs-asg`,
            desiredCapacity: ec2DesiredCapacity,
            minSize: ec2MinSize,
            maxSize: ec2MaxSize,
            vpcZoneIdentifiers: [network.privateSubnetIds[0], network.privateSubnetIds[1]],
            healthCheckType: "EC2",
            mixedInstancesPolicy: {
                instancesDistribution: {
                    onDemandBaseCapacity: 0,
                    onDemandPercentageAboveBaseCapacity: ec2MarketType.toLowerCase() === "spot" ? 0 : 100,
                    spotAllocationStrategy: "price-capacity-optimized",
                },
                launchTemplate: {
                    launchTemplateSpecification: {
                        launchTemplateId: launchTemplate.id,
                        version: "$Latest",
                    },
                },
            },
            tags: [
                { key: "Name", value: `${namePrefix}-ecs-instance`, propagateAtLaunch: true },
                { key: "AmazonECSManaged", value: "true", propagateAtLaunch: true },
            ],
        });

        const capacityProvider = new aws.ecs.CapacityProvider("ecs", {
            name: `${namePrefix}-capacity-provider`,
            autoScalingGroupProvider: {
                autoScalingGroupArn: asg.arn,
                managedTerminationProtection: capacityProviderManagedTerminationProtection.toUpperCase(),
                managedScaling: {
                    status: "ENABLED",
                    targetCapacity: capacityProviderTargetCapacity,
                    minimumScalingStepSize: 1,
                    maximumScalingStepSize: 10,
                },
            },
            tags: commonTags,
        });

        new aws.ecs.ClusterCapacityProviders("ecs", {
            clusterName: ecsCluster.name,
            capacityProviders: [capacityProvider.name],
            defaultCapacityProviderStrategies: [{ capacityProvider: capacityProvider.name, weight: 1 }],
        });

        ecsCapacityProviderName = capacityProvider.name;
    }

    // ── Container Database (useContainerDb: true) ─────────────────────────────
    // Instantiated after ECS cluster so ecsCluster.arn and ecsCapacityProviderName are available.

    if (useContainerDb) {
        containerDatabase = new ContainerDatabaseComponent("database", ctx, {
            network: {
                vpcId: network.vpcId,
                privateSubnetIds: network.privateSubnetIds,
                sgEcsInstancesId: network.sgEcsInstancesId!,
            },
            dbName,
            dbUsername,
            dbPort,
            ecsClusterArn: ecsCluster.arn,
            capacityProviderName: ecsCapacityProviderName,
            dbSecretRecoveryWindowInDays,
        });
    }

    // ── Outputs — all values that service stacks need via StackReference ──────

    return {
        // Network
        vpcId: network.vpcId,
        vpcCidrBlock: network.vpcCidrBlock,
        publicSubnetIds: [network.publicSubnetIds[0], network.publicSubnetIds[1]],
        privateSubnetIds: [network.privateSubnetIds[0], network.privateSubnetIds[1]],
        sgAlbId: network.sgAlbId,
        sgEcsTasksId: network.sgEcsTasksId,
        sgEcsInstancesId: network.sgEcsInstancesId,
        sgDbId: network.sgDbId,
        sgVpcEndpointsId: network.sgVpcEndpointsId,
        privateRtbId: network.privateRtbId,
        // ALB
        albArn: ingress.albArn,
        albDnsName: ingress.albDnsName,
        albArnSuffix: ingress.albArnSuffix,
        httpsListenerArn: ingress.listenerArns[1],  // index 0 = HTTP, 1 = HTTPS
        httpListenerArn: ingress.listenerArns[0],
        // ECS cluster
        ecsClusterName: ecsCluster.name,
        ecsClusterArn: ecsCluster.arn,
        ecsCapacityProviderName,
        ecsInstanceProfileArn,
        // Database — same output shape whether Aurora or container DB
        appDatabaseArn: useContainerDb ? containerDatabase!.appDatabaseArn : database!.appDatabaseArn,
        clusterResourceId: useContainerDb ? containerDatabase!.clusterResourceId : database!.clusterResourceId,
        clusterEndpoint: useContainerDb ? containerDatabase!.clusterEndpoint : database!.clusterEndpoint,
        databaseSecretArn: useContainerDb ? containerDatabase!.appDatabaseArn : database!.appDatabaseArn,
        breakglassDatabaseSecretArn: useContainerDb ? containerDatabase!.appDatabaseArn : database!.breakglassDatabaseArn,
        appDbUsername: useContainerDb ? containerDatabase!.appDbUsername : database!.appDbUsername,
        migrateDbUsername: useContainerDb ? containerDatabase!.migrateDbUsername : database!.migrateDbUsername,
        dbUseIamAuth: useContainerDb ? containerDatabase!.dbUseIamAuth : database!.dbUseIamAuth,
        // Redshift (only exported when Aurora is used and enableRedshift is true)
        ...(!useContainerDb && enableRedshift ? {
            redshiftIntegrationArn: database!.redshiftIntegrationArn,
            redshiftWorkgroupName: database!.redshiftWorkgroupName,
            redshiftEndpoint: database!.redshiftEndpoint,
            redshiftPort: database!.redshiftPort,
            redshiftDatabaseName: database!.redshiftDatabaseName,
            redshiftDbUser: database!.redshiftDbUser,
            redshiftReportingSchema: database!.redshiftReportingSchema,
            redshiftSmokeTestView: database!.redshiftSmokeTestView,
            redshiftAdminPasswordSecretArn: database!.redshiftAdminPasswordSecretArn,
        } : {}),
        // Cognito
        cognitoUserPoolId: cognito.userPoolId,
        cognitoUserPoolArn: cognito.userPoolArn,
        cognitoAppClientId: cognito.appClientId,
        cognitoSecretArn: cognito.cognitoSecretArn,
        // Cognito email sender
        cognitoEmailKeyArn: cognitoEmailKey.arn,
        cognitoEmailSenderRoleArn: cognitoEmailSenderRole.arn,
        // Auth / Frontend secrets
        authSecretArn,
        appAcmCertificateArn,
        wwwAcmCertificateArn,
        // Service Connect
        serviceConnectNamespaceArn: serviceConnectNamespace.arn,
    };
};
