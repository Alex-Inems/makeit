import type { NextConfig } from "next";

const appDomain = (process.env.NEXT_PUBLIC_APP_DOMAIN || "")
  .replace(/^https?:\/\//, "")
  .replace(/^www\./, "")
  .split(":")[0]
  .trim()
  .toLowerCase();

const nextConfig = {
  /* config options here */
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
};

export default nextConfig as NextConfig;
