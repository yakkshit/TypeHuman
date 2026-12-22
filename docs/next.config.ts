import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function nextConfig(phase: string): NextConfig {
  return {
    output: phase === PHASE_DEVELOPMENT_SERVER ? undefined : "export",
    basePath,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next" : ".next-build",
    outputFileTracingRoot: path.join(__dirname),
    images: {
      unoptimized: true
    }
  };
}
