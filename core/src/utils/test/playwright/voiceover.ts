import type { VoiceOverPlaywright } from '@guidepup/playwright';
import { voiceOverTest } from '@guidepup/playwright';
import { mergeTests } from '@playwright/test';

import { test as ionicTest } from './playwright-page';

/**
 * Moves VoiceOver into the page and onto its first element.
 *
 * `navigateToWebContent()` leaves VoiceOver on a marker element
 * that Guidepup then removes. Until VoiceOver moves off it, it
 * re-announces the page whenever the page changes, which drowns
 * out announcements such as a toast's live region.
 */
const moveVoiceOverIntoPage = async (voiceOver: VoiceOverPlaywright) => {
  await voiceOver.navigateToWebContent();
  await voiceOver.next();
};

/**
 * The Ionic test fixtures plus a running VoiceOver instance.
 * Not exported from the index so that the main e2e suite
 * does not load Guidepup.
 *
 * `page.goto` moves VoiceOver into the new page once it has
 * loaded, so tests can act right away. `page.setContent` ends
 * with `page.goto`, so it is covered too. The wrapping happens
 * in the `voiceOver` fixture because Guidepup's `voiceOver`
 * depends on `page`, so `page` cannot depend on `voiceOver`.
 */
export const test = mergeTests(ionicTest, voiceOverTest).extend({
  voiceOver: async ({ page, voiceOver }, use, testInfo) => {
    const goto = page.goto.bind(page);

    page.goto = async (...args: Parameters<typeof page.goto>) => {
      const response = await goto(...args);
      await moveVoiceOverIntoPage(voiceOver);
      return response;
    };

    await use(voiceOver);

    /**
     * Attach everything VoiceOver said during Guidepup's commands,
     * so a failure in CI shows where VoiceOver was.
     */
    await testInfo.attach('voiceover-spoken-phrases', {
      body: (await voiceOver.spokenPhraseLog()).join('\n'),
      contentType: 'text/plain',
    });
  },
});
