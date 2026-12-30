import { defineConfig } from '@playwright/test';

/**
 * Playwright Test Configuration
 *
 * Application: OrbisOne
 * Browser: Google Chrome
 * Framework: Playwright + TypeScript + Allure
 */

export default defineConfig({

  // Clear previous Allure results before every test run
  globalSetup: './global-setup.ts',

  // Test Directory
  testDir: './tests',

  // Test Execution
  timeout: 180_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,

  // Reports
  reporter: [
    [
      'html',
      {
        outputFolder: 'playwright-report',
        open: 'never',
      },
    ],

    [
      'allure-playwright',
      {
        resultsDir:
          process.env.ALLURE_RESULTS_DIR ?? 'allure-results',
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          Application: 'OrbisOne',
          Browser: 'Google Chrome',
          TestFramework: 'Playwright',
        },
      },
    ],
  ],
  

  // Common Settings
  use: {
    channel: 'chrome',
    headless: false,

    launchOptions: {
      args: ['--start-maximized'],
    },

    viewport: null,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  // Browser Project
  projects: [
    {
      name: 'Google Chrome',

      use: {
        viewport: null,
        isMobile: false,
        hasTouch: false,
        channel: 'chrome',
      },
    },
  ],
  

});