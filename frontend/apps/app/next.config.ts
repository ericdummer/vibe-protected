import type { NextConfig } from "next";
import path from "path";
import { config as loadEnv } from "dotenv";

// Load root .env so host `pnpm dev` gets the same vars Docker Compose injects.
// dotenv skips vars already set in process.env, so this never overrides CI/ECS.
loadEnv({ path: path.join(__dirname, "../../../.env") });

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  transpilePackages: ["@frontend/ui"],
};

export default nextConfig;
