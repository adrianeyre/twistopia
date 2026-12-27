import { defineConfig, devices } from '@playwright/test';

const PORT = 3241;
/** Tests a site that is already on the web, instead of a new build on this computer. */
const LIVE = process.env['TWISTOPIA_URL'];
const SITE = LIVE ? new URL(LIVE).origin : `http://localhost:${PORT}`;
const VIEWPORT = { width: 960, height: 540 };

export default defineConfig({
  testDir: 'tests/e2e',
  // Everything is timed by the real clock, so tests must not compete with each other.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: SITE,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: VIEWPORT,
        // Full Chromium, because the smaller headless build cannot capture the mouse.
        channel: 'chromium',
        // Draws with the graphics card where there is one.
        launchOptions: {
          args: [
            '--enable-gpu',
            '--ignore-gpu-blocklist',
            ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
          ],
        },
      },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: VIEWPORT },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: VIEWPORT },
    },
  ],
  ...(!LIVE && {
    webServer: {
      command: 'pnpm run build && pnpm run preview',
      url: SITE,
      // Never test a stale build left running by an earlier session.
      reuseExistingServer: false,
      timeout: 120_000,
    },
  }),
});
