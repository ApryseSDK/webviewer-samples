/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';
import type { ReporterDescription } from '@playwright/test';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '..', '..');
const port = 3002;
const defaultBaseURL = `http://127.0.0.1:${port}`;
const isCI = Boolean(process.env.CI);

const buildReporter = (): ReporterDescription[] => {
  const primaryReporter: ReporterDescription = isCI ? ['github'] : ['list'];
  const htmlReporter: ReporterDescription = ['html', { open: 'never' }];
  return [primaryReporter, htmlReporter];
};

const createDesktopProject = (name: string, deviceName: keyof typeof devices) => ({
  name,
  use: { ...devices[deviceName] },
});

export default defineConfig({
  testDir: path.resolve(projectRoot, '__tests__/e2e'),
  fullyParallel: false,
  forbidOnly: isCI,
  retries: 0,
  workers: isCI ? 1 : undefined,
  reporter: buildReporter(),
  // WebViewer loads the full API (PDFNet) in this sample, which takes longer than the default.
  timeout: 60_000,
  use: {
    baseURL: defaultBaseURL,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node ./node_modules/react-scripts/bin/react-scripts.js start',
      cwd: projectRoot,
      url: defaultBaseURL,
      reuseExistingServer: !isCI,
      // The react-scripts dev server compiles the whole app before it responds.
      timeout: 180_000,
      env: {
        ...process.env,
        BROWSER: 'none',
        HOST: '127.0.0.1',
        PORT: String(port),
      },
    },
  ],
  projects: [
    createDesktopProject('chromium', 'Desktop Chrome'),
  ],
});
