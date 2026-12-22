import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * The native input type rules are shared by every mode and direction.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('input: type'), () => {
    test('should not stretch the number spin buttons', async ({ page, skip }) => {
      /**
       * The rule under test only applies to WebKit spin buttons. The Mobile
       * Chrome project emulates a phone, where Chrome does not draw them,
       * and Firefox draws its own spin buttons that the rule does not reach.
       */
      skip.browser((browserName: string) => browserName !== 'webkit', 'Only WebKit draws the spin buttons under test.');

      await page.setContent(
        `
        <ion-input label="Number" label-placement="stacked" type="number" value="42"></ion-input>
      `,
        config
      );

      const input = page.locator('ion-input');

      /**
       * The spin buttons are only drawn while the input is hovered.
       */
      await input.locator('input').hover();

      await expect(input).toHaveScreenshot(screenshot(`input-type-number`));
    });

    test('should not show the native search cancel button next to the clear button', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Search" label-placement="stacked" type="search" value="query" clear-input="true"></ion-input>
      `,
        config
      );

      const input = page.locator('ion-input');
      await input.locator('input').focus();

      await expect(input).toHaveScreenshot(screenshot(`input-type-search`));
    });
  });
});
