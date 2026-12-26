import { defineConfig } from "@playwright/test";

// Needs the local Supabase stack running (npx supabase start) and migrations applied.
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://127.0.0.1:3000", trace: "off" },
  webServer: { command: "npm run build && npm run start -- -H 127.0.0.1", url: "http://127.0.0.1:3000/login", reuseExistingServer: true, timeout: 240_000 },
});
