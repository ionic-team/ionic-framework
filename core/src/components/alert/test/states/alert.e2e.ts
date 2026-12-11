import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ios', 'md', 'ionic-md'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('alert: input states'), () => {
    /**
     * The Mobile Chrome and Mobile Safari projects emulate a touch device,
     * so `(any-hover: hover)` does not match and the hover styles never
     * apply. Turning off hasTouch and isMobile lets the hover styles apply
     * while the viewport, user agent, and scale factor stay mobile-sized.
     * The Mobile Firefox project is desktop Firefox with a mobile viewport,
     * so it already supports hover.
     */
    test.use({
      hasTouch: false,
      isMobile: false,
    });

    test.beforeEach(async ({ page }) => {
      await page.goto(`/src/components/alert/test/states`, config);
    });

    test('should render all radio states', async ({ page }) => {
      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('#radio').click();
      await ionAlertDidPresent.next();

      const alert = page.locator('ion-alert');
      await expect(alert).toBeVisible();

      const defaultRadio = alert.locator('button.alert-radio-button').first();
      await defaultRadio.hover();

      await expect(alert).toHaveScreenshot(screenshot('alert-radio-states'));
    });

    test('should render all checkbox states', async ({ page }) => {
      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('#checkbox').click();
      await ionAlertDidPresent.next();

      const alert = page.locator('ion-alert');
      await expect(alert).toBeVisible();

      const defaultCheckbox = alert.locator('button.alert-checkbox-button').first();
      await defaultCheckbox.hover();

      await page.waitForChanges();

      await expect(alert).toHaveScreenshot(screenshot('alert-checkbox-states'));
    });
  });
});
