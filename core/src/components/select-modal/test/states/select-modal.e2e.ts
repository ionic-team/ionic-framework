import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ios', 'md', 'ionic-md'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('select-modal: states'), () => {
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
      await page.goto(`/src/components/select-modal/test/states`, config);
    });

    test('should render all radio states', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('#single').click();
      await ionModalDidPresent.next();

      const modal = page.locator('#modal-single');
      const selectModal = modal.locator('ion-select-modal');
      await expect(selectModal).toBeVisible();

      /**
       * After clicking the trigger button, the cursor sits at the
       * button's screen coordinates — which may coincide with the
       * "Default" row once the modal opens, depending on mode/viewport.
       * Without a transition, `mouseenter` doesn't fire and the JS-driven
       * label swap never runs, causing inconsistent hover states in the
       * screenshots.
       */
      await page.mouse.move(0, 0);

      const defaultRow = selectModal.locator('ion-item').first();
      await defaultRow.hover();

      await expect(selectModal).toHaveScreenshot(screenshot('select-modal-radio-states'));
    });

    test('should render all checkbox states', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('#multiple').click();
      await ionModalDidPresent.next();

      const modal = page.locator('#modal-multiple');
      const selectModal = modal.locator('ion-select-modal');
      await expect(selectModal).toBeVisible();

      /**
       * After clicking the trigger button, the cursor sits at the
       * button's screen coordinates — which may coincide with the
       * "Default" row once the modal opens, depending on mode/viewport.
       * Without a transition, `mouseenter` doesn't fire and the JS-driven
       * label swap never runs, causing inconsistent hover states in the
       * screenshots.
       */
      await page.mouse.move(0, 0);

      const defaultRow = selectModal.locator('ion-item').first();
      await defaultRow.hover();

      await expect(selectModal).toHaveScreenshot(screenshot('select-modal-checkbox-states'));
    });
  });
});
