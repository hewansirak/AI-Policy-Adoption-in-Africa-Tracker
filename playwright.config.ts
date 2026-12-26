import { defineConfig, devices } from "@playwright/test";

// Starts the API and the built pages. Run "npm run build" first, with API_URL=http://localhost:3001.
const API = "http://localhost:3001", PAGES = "http://localhost:3100";
const executablePath = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: "web/test/pages",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 3,
  use: { baseURL: PAGES, launchOptions: { executablePath } },
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"] }, testIgnore: "phone.spec.ts" },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: "phone.spec.ts" },
  ],
  webServer: [
    { command: "npm start -w server", url: `${API}/api`, env: { PORT: "3001" }, reuseExistingServer: !process.env.CI },
    { command: "npm start -w web -- -p 3100", url: PAGES, env: { API_URL: API }, reuseExistingServer: !process.env.CI },
  ],
});
