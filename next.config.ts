import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Static generation otherwise fans out to one worker per CPU, and each
    // worker is a full Node process -- which pushed peak build memory past
    // 570MB, more than a small deploy instance has. There are only a
    // handful of pages to prerender, so the parallelism buys almost
    // nothing here.
    cpus: 1,
  },
  // src/lib/db.ts opens data/gurbani.db by a path built at runtime, which
  // file tracing can't follow, so ship it with every server route
  // explicitly. The spreadsheets it's built from are only needed at build
  // time and must stay out of the function bundles.
  outputFileTracingIncludes: {
    "/*": ["./data/gurbani.db"],
  },
  outputFileTracingExcludes: {
    "/*": ["./data/source-xlsx/**/*", "./data/gurbani.db-*"],
  },
};

export default nextConfig;
