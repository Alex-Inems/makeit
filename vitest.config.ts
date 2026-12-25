import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts", "frontend/**/*.test.ts", "backend/**/*.test.ts"],
  },
  resolve: {
    alias: [
      { find: "@/components", replacement: path.resolve(__dirname, "frontend/components") },
      { find: "@/lib/storefront", replacement: path.resolve(__dirname, "frontend/storefront") },
      { find: "@/lib/shop", replacement: path.resolve(__dirname, "backend/shop") },
      { find: "@/lib/auth", replacement: path.resolve(__dirname, "backend/auth") },
      { find: "@/lib/supabase", replacement: path.resolve(__dirname, "backend/supabase") },
      { find: "@", replacement: path.resolve(__dirname) },
    ],
  },
});
