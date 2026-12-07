import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toast: voiceover'), () => {
    test('should announce the message when presented', async ({ page, voiceOver }) => {
      await page.setContent(`<ion-toast message="Your settings have been saved."></ion-toast>`, config);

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
