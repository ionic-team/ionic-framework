import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('loading: voiceover'), () => {
    test('should announce the message when presented', async ({ page, voiceOver }) => {
      /**
       * The button gives VoiceOver something to land on. On an empty
       * page, VoiceOver in CI does not voice the dialog.
       */
      await page.setContent(
        `
        <main>
          <button>Save</button>
        </main>
        <ion-loading message="Saving your changes"></ion-loading>
      `,
        config
      );

      const loading = page.locator('ion-loading');

      /**
       * Presenting moves focus to the loading dialog, which is
       * named by its message, so VoiceOver reads the message.
       */
      const { spokenPhrase } = await voiceOver.capture(
        () => loading.evaluate((el: HTMLIonLoadingElement) => el.present()),
        { capture: true }
      );

      expect(spokenPhrase).toMatch(/saving your changes/i);
    });
  });
});
