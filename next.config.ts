import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Marks each build, so a page restored from an old tab can tell that the site has changed since.
// Kept in the environment because Next.js reads this file again in its other processes.
process.env.NEXT_PUBLIC_BUILD ??=
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36);

const nextConfig: NextConfig = {
  // CLAUDE.md is the guide for coding agents, so Next.js should not write AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  headers: async () => [
    {
      source: "/",
      headers: [
        // Browsers must ask before reusing the page. It names the exact 3D file to load.
        { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        { key: "X-Build", value: process.env.NEXT_PUBLIC_BUILD! },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
