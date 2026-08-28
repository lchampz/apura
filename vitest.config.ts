import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@apura/core": resolve(__dirname, "packages/core/src/index.ts"),
      "@apura/eval": resolve(__dirname, "packages/eval/src/run.ts"),
      "@apura/eval/match": resolve(__dirname, "packages/eval/src/match.ts"),
    },
  },
  test: {
    include: ["packages/**/*.test.ts"],
    environment: "node",
  },
});
