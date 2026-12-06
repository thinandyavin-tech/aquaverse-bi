import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CSVs are read at runtime via process.cwd(), which file tracing can't see on its own.
  outputFileTracingIncludes: {
    "/api/*": ["./data/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
