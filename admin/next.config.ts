import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only use standalone output for Docker/self-hosting; Vercel natively handles deployment tracing
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
