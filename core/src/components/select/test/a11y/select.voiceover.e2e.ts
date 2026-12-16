import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('select: voiceover'), () => {
    test(
      'should announce the error text when the select becomes invalid',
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
          <ion-select label="Country" helper-text="Where you live" error-text="Choose a country">
            <ion-select-option value="pt">Portugal</ion-select-option>
            <ion-select-option value="us">United States</ion-select-option>
          </ion-select>
        </main>
      `,
          config
        );

        /**
         * On the field, the test would pass without the alert,
         * so check that VoiceOver starts on the button.
         */
        expect(await voiceOver.lastSpokenPhrase()).toMatch(/back/i);

        const select = page.locator('ion-select');

        /**
         * Form libraries such as Angular's mark an invalid field by
         * adding these classes, which swaps the helper text for the
         * error text.
         */
        const { spokenPhrase } = await voiceOver.capture(
          () => select.evaluate((el: HTMLIonSelectElement) => el.classList.add('ion-invalid', 'ion-touched')),
          { capture: true }
        );

        expect(spokenPhrase).toMatch(/choose a country/i);
      }
    );
  });
});
