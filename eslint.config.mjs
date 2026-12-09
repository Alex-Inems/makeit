import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Client pages still load JSON in effects. Do not "fix" with a rewrite in an unrelated PR.
      "react-hooks/set-state-in-effect": "off",
      // Tenant media URLs are not on the Next image optimizer.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "generated/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
