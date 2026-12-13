import path from "node:path";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://localhost:3010",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  outputDir: path.join(__dirname, "test-results"),
});
