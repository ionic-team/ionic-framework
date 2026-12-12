import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * Item behavior is the same across modes & directions
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input-otp: item functionality'), () => {
    test('should focus the first empty input box when clicking the item padding', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8186',
      });

      await page.setContent(
        `
        <ion-item>
          <ion-input-otp aria-label="Code" value="1"></ion-input-otp>
        </ion-item>
      `,
        config
      );

      const item = page.locator('ion-item');

      // Clicks the padded space within the item
      await item.click({
        position: {
          x: 5,
          y: 5,
        },
      });

      await expect(page.locator('ion-input-otp input').nth(1)).toBeFocused();
    });

    test('should not show a pointer cursor on the item', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8186',
      });

      await page.setContent(
        `
        <ion-item>
          <ion-input-otp aria-label="Code"></ion-input-otp>
        </ion-item>
      `,
        config
      );

      // Like an input or a textarea, an input-otp needs no pointer cursor
      await expect(page.locator('ion-item')).toHaveCSS('cursor', 'auto');
    });

    test('should not activate another control when clicking the item padding', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8186',
      });

      await page.setContent(
        `
        <ion-item>
          <ion-checkbox slot="start" aria-label="Remember"></ion-checkbox>
          <ion-input-otp aria-label="Code"></ion-input-otp>
        </ion-item>
      `,
        config
      );

      const item = page.locator('ion-item');

      // An item with more than one control does not forward padding clicks
      await item.click({
        position: {
          x: 5,
          y: 5,
        },
      });

      await expect(page.locator('ion-checkbox')).not.toHaveJSProperty('checked', true);
    });
  });
});
