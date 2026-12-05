import type { NextConfig } from "next";

const nextConfig = {
  /* config options here */
  allowedDevOrigins: ["*.localhost", "*.lvh.me", "lvh.me", "*.makeit.com", "*.makeit.test"],
  experimental: {
    agentFeedback: true,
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
