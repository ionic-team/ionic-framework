import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toast: voiceover'), () => {
    test('should announce the message when presented', { tag: '@announcement' }, async ({ page, voiceOver }) => {
      /**
       * The button gives VoiceOver something to land on. On an empty
       * page, VoiceOver in CI does not voice the announcement.
       */
      await page.setContent(
        `
        <main>
          <button>Save</button>
        </main>
        <ion-toast message="Your settings have been saved."></ion-toast>
      `,
        config
      );

      const toast = page.locator('ion-toast');

      /**
       * VoiceOver speaks the live region on its own, so capture
       * everything it says after the toast is presented.
       */
      const { spokenPhrase } = await voiceOver.capture(
        () => toast.evaluate((el: HTMLIonToastElement) => el.present()),
        { capture: true }
      );

      expect(spokenPhrase).toMatch(/your settings have been saved/i);
    });
  });
});
