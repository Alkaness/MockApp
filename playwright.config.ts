import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// One log per run; workers inherit the value from the main process.
process.env.NET_GUARD_LOG ??= resolve(
  tmpdir(),
  `mockup-net-guard-${process.pid}.log`,
);
const netGuard = pathToFileURL(resolve('tests/e2e/support/net-guard.mjs'));

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  globalTeardown: './tests/e2e/support/net-teardown.ts',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        },
      },
    },
  ],
  webServer: {
    // The guard wraps only the running server: `next build` checks the registry for
    // security advisories (experimental.agentUpgrade) and skips it when offline.
    command: `npm run build && NODE_OPTIONS='--import ${netGuard}' npm run start -- --port 3100`,
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      LLM_PROVIDER: 'mock',
      LLM_API_KEY: '',
      NEXT_TELEMETRY_DISABLED: '1',
      NET_GUARD_LOG: process.env.NET_GUARD_LOG,
    },
  },
});
