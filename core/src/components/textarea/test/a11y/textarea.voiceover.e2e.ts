import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: voiceover'), () => {
    test(
      'should announce the error text when the textarea becomes invalid',
      { tag: '@announcement' },
      async ({ page, voiceOver }) => {
        /**
         * VoiceOver lands on the button, so only the error text's
         * alert can announce the error. On the field itself, VoiceOver
         * would also read the error through `aria-describedby`.
         */
        await page.setContent(
          `
        <main>
          <button>Back</button>
          <ion-textarea label="Comments" helper-text="Tell us what you think" error-text="Enter a comment"></ion-textarea>
        </main>
      `,
          config
        );

        /**
         * On the field, the test would pass without the alert,
         * so check that VoiceOver starts on the button.
         */
        expect(await voiceOver.lastSpokenPhrase()).toMatch(/back/i);

        const textarea = page.locator('ion-textarea');

        /**
         * Form libraries such as Angular's mark an invalid field by
         * adding these classes, which swaps the helper text for the
         * error text.
         */
        const { spokenPhrase } = await voiceOver.capture(
          () => textarea.evaluate((el: HTMLIonTextareaElement) => el.classList.add('ion-invalid', 'ion-touched')),
          { capture: true }
        );

        expect(spokenPhrase).toMatch(/enter a comment/i);
      }
    );
  });
});
