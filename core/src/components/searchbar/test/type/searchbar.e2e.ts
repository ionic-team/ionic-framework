import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * The native input type rules are shared by every mode and direction.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('searchbar: type'), () => {
    test('should not stretch the number spin buttons', async ({ page, skip }) => {
      /**
       * The rule under test only applies to WebKit spin buttons. The Mobile
       * Chrome project emulates a phone, where Chrome does not draw them,
       * and Firefox draws its own spin buttons that the rule does not reach.
       */
      skip.browser((browserName: string) => browserName !== 'webkit', 'Only WebKit draws the spin buttons under test.');

      await page.setContent(
        `
        <ion-searchbar type="number" value="42"></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      /**
       * The spin buttons are only drawn while the input is hovered.
       */
      await searchbar.locator('input').hover();

      await expect(searchbar).toHaveScreenshot(screenshot(`searchbar-type-number`));
    });
  });
});
