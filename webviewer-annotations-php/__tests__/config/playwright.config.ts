/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';
import type { ReporterDescription } from '@playwright/test';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '..', '..');
const port = 8282;
const defaultBaseURL = `http://127.0.0.1:${port}`;
const isCI = Boolean(process.env.CI);
// Set PHP_BINARY when php is not on the PATH, e.g. PHP_BINARY=C:/xampp/php/php.exe
const phpBinary = process.env.PHP_BINARY || 'php';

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
  // The tests share the saved XFDF file, so they run one at a time.
  fullyParallel: false,
  forbidOnly: isCI,
  retries: 0,
  workers: 1,
  reporter: buildReporter(),
  use: {
    baseURL: defaultBaseURL,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      // The PHP built-in server serves the project root, like the PHP environment described in the README.
      command: `"${phpBinary}" -S 127.0.0.1:${port} -t .`,
      cwd: projectRoot,
      url: `${defaultBaseURL}/client/index.html`,
      reuseExistingServer: false,
    },
  ],
  projects: [
    createDesktopProject('chromium', 'Desktop Chrome'),
  ],
});
