import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ios', 'md', 'ionic-md'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('select-popover: states'), () => {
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
      await page.goto(`/src/components/select-popover/test/states`, config);
    });

    test('should render all radio states', async ({ page }) => {
      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      await page.locator('#single').click();
      await ionPopoverDidPresent.next();

      const popover = page.locator('#popover-single');
      const selectPopover = popover.locator('ion-select-popover');
      await expect(selectPopover).toBeVisible();

      const defaultRow = selectPopover.locator('ion-item').first();
      await defaultRow.hover();

      await expect(selectPopover).toHaveScreenshot(screenshot('select-popover-radio-states'));
    });

    test('should render all checkbox states', async ({ page }) => {
      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      await page.locator('#multiple').click();
      await ionPopoverDidPresent.next();

      const popover = page.locator('#popover-multiple');
      const selectPopover = popover.locator('ion-select-popover');
      await expect(selectPopover).toBeVisible();

      const defaultRow = selectPopover.locator('ion-item').first();
      await defaultRow.hover();

      await expect(selectPopover).toHaveScreenshot(screenshot('select-popover-checkbox-states'));
    });
  });
});
