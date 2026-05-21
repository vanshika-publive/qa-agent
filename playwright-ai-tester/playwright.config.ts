import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  globalSetup: './tests/auth.setup.ts',
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  retries: 0,
  reporter: [
    ['json', { outputFile: 'reports/results.json' }],
    ['html'],
    ['list'],
  ],
  outputDir: './reports/artifacts',
  use: {
    browserName: 'chromium',
    headless: false,
    storageState: '.auth/session.json',
    baseURL: process.env.DASHBOARD_URL,
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
