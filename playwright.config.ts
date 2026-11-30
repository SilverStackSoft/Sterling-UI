import { defineConfig, devices } from '@playwright/test';

// PW_PORT lets the suite reuse a playground dev server already running on another port.
const port = Number(process.env.PW_PORT ?? 5173);

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -w examples/html -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
