import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

/**
 * The announcement does not depend on mode or direction.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('radio-group: voiceover'), () => {
    test(
      'should announce the error text when the radio group becomes invalid',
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
          <ion-radio-group helper-text="Pick one plan" error-text="Choose a plan">
            <ion-radio value="basic">Basic</ion-radio>
            <ion-radio value="pro">Pro</ion-radio>
          </ion-radio-group>
        </main>
      `,
          config
        );

        /**
         * On the field, the test would pass without the alert,
         * so check that VoiceOver starts on the button.
         */
        expect(await voiceOver.lastSpokenPhrase()).toMatch(/back/i);

        const radioGroup = page.locator('ion-radio-group');

        /**
         * Form libraries such as Angular's mark an invalid field by
         * adding these classes, which swaps the helper text for the
         * error text.
         */
        const { spokenPhrase } = await voiceOver.capture(
          () => radioGroup.evaluate((el: HTMLIonRadioGroupElement) => el.classList.add('ion-invalid', 'ion-touched')),
          { capture: true }
        );

        expect(spokenPhrase).toMatch(/choose a plan/i);
      }
    );
  });
});
