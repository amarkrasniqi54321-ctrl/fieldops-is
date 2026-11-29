import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    setupFiles: ["./src/test/setup.ts"],
    include: ["tests/**/*.test.ts", "src/**/*.test.{ts,tsx}"],
    css: true,
    testTimeout: 10_000,
    hookTimeout: 10_000,
  },
});
