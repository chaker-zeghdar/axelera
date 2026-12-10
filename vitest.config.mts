import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: {
    include: ["lib/**/*.test.ts", "app/**/*.test.ts", "hooks/**/*.test.ts"],
    environment: "node",
    // Data-layer tests run against the demo fixtures.
    env: { NEXT_PUBLIC_DEMO_MODE: "true" },
  },
});
