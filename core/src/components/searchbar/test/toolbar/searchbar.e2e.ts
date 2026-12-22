import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * Only the iOS theme styles a searchbar differently inside a colored toolbar.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('searchbar: toolbar'), () => {
    test('should use the toolbar color when inside a colored toolbar', async ({ page }) => {
      await page.setContent(
        `
        <ion-toolbar color="primary">
          <ion-searchbar value="Search value" show-cancel-button="always"></ion-searchbar>
        </ion-toolbar>
      `,
        config
      );

      const toolbar = page.locator('ion-toolbar');

      await expect(toolbar).toHaveScreenshot(screenshot(`searchbar-toolbar-color`));
    });

    test('should use its own color when it has one inside a colored toolbar', async ({ page }) => {
      await page.setContent(
        `
        <ion-toolbar color="primary">
          <ion-searchbar color="danger" value="Search value" show-cancel-button="always"></ion-searchbar>
        </ion-toolbar>
      `,
        config
      );

      const toolbar = page.locator('ion-toolbar');

      await expect(toolbar).toHaveScreenshot(screenshot(`searchbar-toolbar-color-searchbar-color`));
    });
  });
});
