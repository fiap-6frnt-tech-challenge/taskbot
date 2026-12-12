import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "unidade", include: ["test/*.test.ts"] } },
      {
        test: {
          name: "integracao",
          include: ["test/integracao/**/*.test.ts"],
          globalSetup: ["test/integracao/preparar.ts"],
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
