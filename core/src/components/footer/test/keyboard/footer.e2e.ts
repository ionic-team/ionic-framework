import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('footer: keyboard'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-content>
          <ion-input label="Name"></ion-input>
        </ion-content>
        <ion-footer>
          <ion-toolbar>
            <ion-title>Footer</ion-title>
          </ion-toolbar>
        </ion-footer>
      `,
        config
      );
    });

    test('should keep the safe area padding when the keyboard shows with nothing focused', async ({
      page,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8005',
      });

      const footer = page.locator('ion-footer');

      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
      await page.waitForChanges();

      await expect(footer).toHaveClass(/footer-toolbar-padding/);
    });

    test('should remove the safe area padding when the keyboard shows with an input focused', async ({ page }) => {
      const footer = page.locator('ion-footer');

      await page.locator('ion-input input').focus();
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));

      await expect(footer).not.toHaveClass(/footer-toolbar-padding/);
    });
  });
});
