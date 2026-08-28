import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@apura/engine": resolve(__dirname, "packages/engine/src/index.ts"),
    },
  },
  test: {
    include: ["packages/engine/**/*.test.ts"],
    environment: "node",
    env: {
      APURA_SIMILARITY: "1",
    },
  },
});
