import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pino uses Node APIs; keep it out of the server bundle.
  serverExternalPackages: ["pino"],
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
