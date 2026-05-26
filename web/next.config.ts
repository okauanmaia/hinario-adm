import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces .next/standalone/ with a self-contained server.js plus only the
  // runtime deps that are actually used. Makes VPS deploy a copy + node server.js.
  output: "standalone",
};

export default nextConfig;
