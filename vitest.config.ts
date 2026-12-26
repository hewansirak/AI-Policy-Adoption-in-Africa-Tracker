import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["{shared,server,tools,web}/test/**/*.test.ts"] } });
