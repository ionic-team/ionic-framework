import { withGuidepup } from '@guidepup/playwright';
import { devices } from '@playwright/test';

import baseConfig from './playwright.config';

/**
 * Runs the VoiceOver tests on macOS. Only one VoiceOver instance can run
 * at a time, so `withGuidepup` runs a single headed worker.
 *
 * Chromium is used because Playwright's WebKit build does not
 * voice live regions, so announcements could not be tested.
 */
export default withGuidepup({
  ...baseConfig,
  testMatch: '*.voiceover.e2e.ts',
  testIgnore: undefined,
  /**
   * Starting VoiceOver and moving it into the page
   * take far longer than the default 30 seconds.
   */
  timeout: 5 * 60 * 1000,
  projects: [
    {
      name: 'VoiceOver Chrome',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});
