import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const API_PORT = 4100;
const BASE = `http://localhost:${PORT}`;
const API = `http://localhost:${API_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  reporter: "list",
  use: { baseURL: BASE, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // The Campus Booking API (backend/, from the Lab Mid)
      command: "node backend/src/server.js",
      url: `${API}/api/v1/health`,
      reuseExistingServer: false,
      env: { PORT: String(API_PORT), JWT_SECRET: "e2e-api-secret", LOG_LEVEL: "warn" },
    },
    {
      // The Next.js frontend
      command: `npx next start -p ${PORT}`,
      url: `${BASE}/api/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { API_BASE_URL: API, NEXTAUTH_URL: BASE, NEXTAUTH_SECRET: "e2e-nextauth-secret" },
    },
  ],
});
