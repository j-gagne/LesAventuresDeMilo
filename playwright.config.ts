import { defineConfig } from '@playwright/test';

const rootUrl = 'http://127.0.0.1:4173/';
const nestedUrl = 'http://127.0.0.1:4174/LesAventuresDeMilo/';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // Un échec reste bloquant; arrêt anticipé pour conserver vite ses diagnostics.
  maxFailures: process.env.CI ? 5 : 0,
  // Les navigateurs WebGL ne se disputent pas le CPU du runner sans GPU.
  workers: process.env.CI ? 1 : 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium-root', use: { browserName: 'chromium', baseURL: rootUrl, viewport: { width: 1280, height: 720 } } },
    { name: 'chromium-subpath', use: { browserName: 'chromium', baseURL: nestedUrl, viewport: { width: 1280, height: 720 } } },
    { name: 'webkit-mobile-root', use: { browserName: 'webkit', baseURL: rootUrl, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } },
    { name: 'webkit-mobile-subpath', use: { browserName: 'webkit', baseURL: nestedUrl, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } },
  ],
  webServer: [
    { command: 'npm run preview', url: rootUrl, reuseExistingServer: false },
    // Deux builds distincts sont servis intentionnellement, sur des ports distincts.
    { command: 'npm run preview -- --outDir=dist-subpath --base=/LesAventuresDeMilo/ --port=4174 --bypass-lock', url: nestedUrl, reuseExistingServer: false },
  ],
});
