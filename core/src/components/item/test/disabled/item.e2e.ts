import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions
 */
configs({ modes: ['ionic-md', 'md', 'ios'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('item: disabled state'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.goto(`/src/components/item/test/disabled`, config);

      await page.setIonViewport();

      await expect(page).toHaveScreenshot(screenshot(`item-disabled-diff`));
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('item: disabled control'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-item>
          <ion-select label="Fruit" interface="alert">
            <ion-select-option value="apple">Apple</ion-select-option>
          </ion-select>
        </ion-item>
      `,
        config
      );
    });

    test('should not treat a select disabled through the property as its interactive control', async ({
      page,
    }, testInfo) => {
      testInfo.annotations.push({ type: 'issue', description: 'FW-8183' });

      const item = page.locator('ion-item');

      await page.locator('ion-select').evaluate((el: HTMLIonSelectElement) => (el.disabled = true));
      await page.waitForChanges();

      await expect(item).not.toHaveClass(/item-control-needs-pointer-cursor/);
    });

    test('should forward clicks to a select re-enabled through the property', async ({ page }, testInfo) => {
      testInfo.annotations.push({ type: 'issue', description: 'FW-8183' });

      const item = page.locator('ion-item');
      const select = page.locator('ion-select');

      await select.evaluate((el: HTMLIonSelectElement) => (el.disabled = true));
      await page.waitForChanges();
      await select.evaluate((el: HTMLIonSelectElement) => (el.disabled = false));
      await page.waitForChanges();

      await expect(item).toHaveClass(/item-control-needs-pointer-cursor/);

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');

      // Click the item's end padding, outside the select.
      const box = (await item.boundingBox())!;
      await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2);

      await ionAlertDidPresent.next();
      await expect(page.locator('ion-alert')).toBeVisible();
    });
  });
});
