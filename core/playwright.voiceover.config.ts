import { withGuidepup } from '@guidepup/playwright';
import { devices } from '@playwright/test';

import baseConfig from './playwright.config';

/**
 * Runs the VoiceOver tests on macOS. Only one VoiceOver instance can run
 * at a time, so `withGuidepup` runs a single headed worker.
 *
 * Playwright can't drive the Safari app, so WebKit is the closest
 * match to VoiceOver in Safari. Its build does not voice live
 * regions, so tests tagged `@announcement` run in Chromium only.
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
    /**
     * The same devices as the Mobile Chrome and
     * Mobile Safari projects in playwright.config.ts.
     */
    {
      name: 'VoiceOver Mobile Chrome',
      use: {
        browserName: 'chromium',
        ...devices['Pixel 5'],
      },
    },
    {
      name: 'VoiceOver Mobile Safari',
      use: {
        browserName: 'webkit',
        ...devices['iPhone 12'],
      },
      grepInvert: /@announcement/,
    },
  ],
});
