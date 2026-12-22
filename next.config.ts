import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  outputFileTracingIncludes: { "/write": ["./content/posts/*.mdx"] },
  turbopack: { root: process.cwd() },
};

export default createMDX()(nextConfig);
