import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    "diagnostics/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "**/*-Backup-*/**",
    "Todo3-Final-Verification-Backup-20261209-191745/**",
    "Todo3-Isolation-Fix-Backup-20261209-191950/**",
    "W1-Repair-Backup-20261210-123415/**",
  ]),
]);

export default eslintConfig;
