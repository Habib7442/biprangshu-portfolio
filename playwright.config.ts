import { defineConfig } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${port}`, browserName: "chromium" },
  projects: [
    { name: "phone", use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  // Tests the production build, so run "npm run build" first.
  webServer: {
    command: `npm run start -- --port ${port}`,
    port,
    reuseExistingServer: false,
    // A computer short of memory can take more than the usual minute to start it.
    timeout: 180_000,
  },
});
