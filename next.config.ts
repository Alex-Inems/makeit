import type { NextConfig } from "next";

const appDomain = (process.env.NEXT_PUBLIC_APP_DOMAIN || "")
  .replace(/^https?:\/\//, "")
  .replace(/^www\./, "")
  .split(":")[0]
  .trim()
  .toLowerCase();

const nextConfig = {
  allowedDevOrigins: ["*.localhost", "*.lvh.me", "lvh.me", ...(appDomain ? [appDomain, `*.${appDomain}`] : [])],
  experimental: {
    agentFeedback: true,
    serverActions: {
      bodySizeLimit: "50mb",
    },
    proxyClientMaxBodySize: "50mb",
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
  async headers() {
    return [
      {
        source: "/dashboard/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/dashboard/" },
        ],
      },
      {
        source: "/dashboard/manifest.webmanifest",
        headers: [{ key: "Content-Type", value: "application/manifest+json" }],
      },
    ];
  },
};

export default nextConfig as NextConfig;
