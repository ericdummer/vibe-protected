import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import { StackContext } from "../context";

export interface CognitoArgs {
    passwordMinLength: number;
    passwordRequireUppercase: boolean;
    passwordRequireLowercase: boolean;
    passwordRequireNumbers: boolean;
    passwordRequireSymbols: boolean;
    secretRecoveryWindowInDays: number;
    customEmailSender?: {
        lambdaArn: pulumi.Input<string>;
        kmsKeyId: pulumi.Input<string>;
    };
}

export class CognitoComponent extends pulumi.ComponentResource {
    public readonly userPoolId: pulumi.Output<string>;
    public readonly userPoolArn: pulumi.Output<string>;
    public readonly appClientId: pulumi.Output<string>;
    public readonly cognitoSecretArn: pulumi.Output<string>;

    constructor(name: string, ctx: StackContext, args: CognitoArgs, opts?: pulumi.ComponentResourceOptions) {
        super("custom:components:CognitoComponent", name, {}, opts);

        const { namePrefix, commonTags, awsRegion } = ctx;

        // ── User Pool ─────────────────────────────────────────────────────────

        const userPool = new aws.cognito.UserPool("app", {
            name: `${namePrefix}-users`,
            usernameAttributes: ["email"],
            autoVerifiedAttributes: ["email"],
            usernameConfiguration: {
                caseSensitive: false,
            },
            passwordPolicy: {
                minimumLength: args.passwordMinLength,
                requireUppercase: args.passwordRequireUppercase,
                requireLowercase: args.passwordRequireLowercase,
                requireNumbers: args.passwordRequireNumbers,
                requireSymbols: args.passwordRequireSymbols,
            },
            verificationMessageTemplate: {
                defaultEmailOption: "CONFIRM_WITH_CODE",
                emailSubject: "Your verification code",
                emailMessage: "Your verification code is {####}",
            },
            lambdaConfig: args.customEmailSender ? {
                customEmailSender: {
                    lambdaArn: args.customEmailSender.lambdaArn,
                    lambdaVersion: "V1_0",
                },
                kmsKeyId: args.customEmailSender.kmsKeyId,
            } : undefined,
            schemas: [
                {
                    name: "persona",
                    attributeDataType: "String",
                    mutable: false,
                    required: false,
                    stringAttributeConstraints: { minLength: "1", maxLength: "50" },
                },
                {
                    name: "first_name",
                    attributeDataType: "String",
                    mutable: true,
                    required: false,
                    stringAttributeConstraints: { minLength: "1", maxLength: "255" },
                },
                {
                    name: "last_name",
                    attributeDataType: "String",
                    mutable: true,
                    required: false,
                    stringAttributeConstraints: { minLength: "1", maxLength: "255" },
                },
            ],
            tags: commonTags,
        }, { parent: this });

        // ── Groups ────────────────────────────────────────────────────────────

        for (const persona of ["admin", "member"]) {
            new aws.cognito.UserGroup(`group_${persona}`, {
                userPoolId: userPool.id,
                name: persona,
            }, { parent: this });
        }

        // ── App Client ────────────────────────────────────────────────────────

        const appClient = new aws.cognito.UserPoolClient("app", {
            name: `${namePrefix}-app-client`,
            userPoolId: userPool.id,
            generateSecret: true,
            explicitAuthFlows: [
                "ALLOW_USER_PASSWORD_AUTH",
                "ALLOW_REFRESH_TOKEN_AUTH",
                "ALLOW_USER_SRP_AUTH",
            ],
            preventUserExistenceErrors: "ENABLED",
        }, { parent: this });

        // ── Secret (pool ID + client ID for ECS env injection) ────────────────

        const secret = new aws.secretsmanager.Secret("cognito", {
            name: `${namePrefix}/app/cognito`,
            recoveryWindowInDays: args.secretRecoveryWindowInDays,
            tags: commonTags,
        }, { parent: this });

        new aws.secretsmanager.SecretVersion("cognito", {
            secretId: secret.id,
            secretString: pulumi.jsonStringify({
                userPoolId: userPool.id,
                clientId: appClient.id,
                clientSecret: appClient.clientSecret,
                region: awsRegion,
            }),
        }, { parent: this });

        this.userPoolId = userPool.id;
        this.userPoolArn = userPool.arn;
        this.appClientId = appClient.id;
        this.cognitoSecretArn = secret.arn;

        this.registerOutputs({
            userPoolId: this.userPoolId,
            userPoolArn: this.userPoolArn,
            appClientId: this.appClientId,
            cognitoSecretArn: this.cognitoSecretArn,
        });
    }
}
