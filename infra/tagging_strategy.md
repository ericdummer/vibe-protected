# Pulumi Tagging Strategy

A well-structured tagging strategy provides instant context during operational incidents and facilitates cost reporting. This guide outlines a recommended tagging taxonomy and demonstrates how to implement it within your Pulumi project.

---

## 1. Tag Taxonomy

To satisfy both **cost reporting** and **easy debugging** goals, resources should be tagged with a consistent schema. 

### A. Cost Allocation Tags (Financial Reporting)
These tags focus on where the budget is spent and who is responsible for the costs.

| Tag Key | Example Values | Purpose |
| :--- | :--- | :--- |
| `Environment` | `prod`, `stage`, `dev`, `sandbox` | Groups billing by deployment tier. |
| `Project` | `demo-startup`, `payment-gateway` | Tracks overall product/initiative costs. |
| `CostCenter` | `fin-104`, `rnd-marketing` | Maps resources to accounting ledger codes. |
| `Owner` | `billing-alerts@company.com`, `growth-team` | Identifies the team or email to contact for cost anomalies. |
| `AutoStop` | `true`, `false` | Tag sandbox/dev resources to be shut down off-hours to save cost. |

### B. Operational & Debugging Tags (Incident Management)
These tags help engineers trace an active resource in AWS back to the exact line of code, branch, or Pulumi stack that owns it.

| Tag Key | Example Values | Purpose |
| :--- | :--- | :--- |
| `ManagedBy` | `Pulumi` | Instantly distinguishes IaC resources from manual configuration. |
| `PulumiProject` | `foundation`, `app`, `backend` | Identifies which Pulumi workspace contains this resource. |
| `PulumiStack` | `stage`, `prod`, `dev` | Points to the active Pulumi stack state file. |
| `GitRepo` | `pm-startup/demo-service` | The code repository managing this resource. |
| `GitCommit` | `d7a5b3f2` | Exact git commit hash of the last deployment. |
| `GitBranch` | `main`, `feature/billing` | Branch from which the deployment was triggered. |
| `Criticality` | `tier-1`, `tier-3` | Incident priority (e.g. tier-1 triggers immediate wakeups). |

---

## 2. Implementation Strategies in Pulumi

You can apply these tags automatically across your infra using standard Pulumi TypeScript features.

### Option A: AWS Provider Default Tags (Recommended)
The AWS provider supports `defaultTags`, which automatically propagates tags to all resources managed by that provider instance. This eliminates the need to manually pass tags to every individual resource.

In `infra/app/index.ts`:

```typescript
import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

export = async () => {
    const config = new pulumi.Config();
    const environment = config.get("environment") || "dev";
    const projectName = pulumi.getProject();
    const stackName = pulumi.getStack();

    // Load additional manual tags from configuration
    const customTags = config.getObject<Record<string, string>>("tags") || {};

    // Standard base tags for all resources in this stack
    const baseTags = {
        Environment: environment,
        Project: projectName,
        PulumiProject: projectName,
        PulumiStack: stackName,
        ManagedBy: "Pulumi",
        GitRepo: process.env.GITHUB_REPOSITORY || "unknown",
        GitCommit: process.env.GITHUB_SHA || "unknown",
        ...customTags,
    };

    // Instantiate provider with default tags
    const awsProvider = new aws.Provider("aws-provider", {
        region: "us-west-2",
        defaultTags: {
            tags: baseTags,
        },
    });

    // Pass the provider to all child resources or stack modules
    const bucket = new aws.s3.BucketV2("my-bucket", {}, { provider: awsProvider });
};
```

---

### Option B: Pulumi Stack Transformations (Global Fallback)
If you are using multiple providers or third-party Pulumi components that do not inherit from the standard AWS provider default tags, you can use a **Stack Transformation**. This dynamically injects tags into every registered resource during the Pulumi engine run.

Define this in a shared utility or directly in your entry point:

```typescript
import * as pulumi from "@pulumi/pulumi";

export function createTaggingTransformation(commonTags: Record<string, string>): pulumi.ResourceTransformation {
    return (args: pulumi.ResourceTransformationArgs) => {
        // Only apply tags to resources that support the "tags" property
        if (args.props && "tags" in args.props) {
            return {
                props: {
                    ...args.props,
                    tags: {
                        ...args.props.tags,
                        ...commonTags,
                    },
                },
                opts: args.opts,
            };
        }
        return undefined;
    };
}
```

Apply the transformation to the parent component or globally in your entry stack:

```typescript
import * as pulumi from "@pulumi/pulumi";
import { createTaggingTransformation } from "./transformations";

// Register transformation globally for the entire stack
pulumi.runtime.registerStackTransformation(
    createTaggingTransformation({
        Environment: "stage",
        ManagedBy: "Pulumi",
        Project: "demo-startup",
    })
);
```

---

### Option C: Enhance Your Existing Context Helper
Your project already utilizes a context helper called `StackContext` inside `infra/components/context.ts`. 

We can enrich `StackContext` to accept cost reporting tags and enforce standard tagging conventions without changing your current modular project architecture.

#### 1. Update `infra/components/context.ts`:

```typescript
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
    // Collect deployment metadata from CI/CD environments
    const gitRepo = process.env.GITHUB_REPOSITORY || "pm-startup/demo-service";
    const gitCommit = process.env.GITHUB_SHA || "local";
    const gitBranch = process.env.GITHUB_REF_NAME || "local";

    return {
        projectName,
        environment,
        awsRegion,
        namePrefix: `${projectName}-${environment}`,
        commonTags: {
            // Debugging Metadata
            "pulumi:project": projectName,
            "pulumi:stack": pulumi.getStack(),
            "managed-by": "Pulumi",
            "git:repo": gitRepo,
            "git:commit": gitCommit,
            "git:branch": gitBranch,

            // Cost & Ownership Metadata
            "Environment": environment,
            "Project": projectName,
            "CostCenter": extraTags["CostCenter"] || "default-engineering",
            "Owner": extraTags["Owner"] || "platform-team@company.com",
            "Criticality": extraTags["Criticality"] || "tier-3",
            
            // Merge custom tags passed via Pulumi Config
            ...extraTags,
        },
    };
}
```

#### 2. Configure default tags in `Pulumi.<stack>.yaml` files:
You can supply stack-specific overrides for operational tags directly in your Pulumi configuration files:

```yaml
config:
  aws:region: us-west-2
  demo-startup:projectName: demo-startup
  demo-startup:environment: stage
  demo-startup:tags:
    CostCenter: "fin-204"
    Owner: "backend-team@company.com"
    Criticality: "tier-2"
```

---

## 3. Best Practices for Cost Reporting and Debugging

1. **Enable AWS Cost Allocation Tags**:
   After applying these tags through Pulumi, you must log into the **AWS Billing Console**, navigate to **Cost Allocation Tags**, search for your tag keys (e.g., `CostCenter`, `Environment`, `Project`), and click **Activate**. It can take up to 24 hours for activated tags to populate cost logs.
2. **Handle Case Sensitivity**:
   AWS billing treats `Environment` and `environment` as two separate tags. Standardize on case-sensitive patterns (e.g., all lowercase or strict CamelCase) and enforce it via your `StackContext` helper.
3. **Set Up Budgets & Alerts**:
   Use your `Environment` and `CostCenter` tags to set up AWS Budgets with Slack/Email notifications if a specific environment's costs spike unexpectedly.
