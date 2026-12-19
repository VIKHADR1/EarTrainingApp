import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 240000,
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:8443",
    channel: process.env.BROWSER_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
