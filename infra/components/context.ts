import * as pulumi from "@pulumi/pulumi";

export interface StackContext {
    projectName: string;
    environment: string;
    awsRegion: string;
    namePrefix: string;
    commonTags: Record<string, pulumi.Input<string>>;
}

export function makeContext(
    projectName: string,
    environment: string,
    awsRegion: string,
    extraTags: Record<string, string> = {}
): StackContext {
    return {
        projectName,
        environment,
        awsRegion,
        namePrefix: `${projectName}-${environment}`,
        commonTags: {
            project: projectName,
            environment,
            managedBy: "Pulumi",
            ...extraTags,
        },
    };
}
