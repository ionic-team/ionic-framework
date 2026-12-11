import { configs, test } from '@utils/test/playwright';

import { ActionSheetFixture } from '../basic/fixture';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ios', 'md', 'ionic-md'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('action sheet: states'), () => {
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

    test('should render all button states', async ({ page }) => {
      await page.goto(`/src/components/action-sheet/test/states`, config);

      const actionSheetFixture = new ActionSheetFixture(page, screenshot);

      await actionSheetFixture.open('#basic');

      const defaultButton = page.locator('ion-action-sheet button.action-sheet-button').first();
      await defaultButton.hover();

      await actionSheetFixture.screenshot('states');
    });
  });
});

/**
 * Only iOS has a destructive button color.
 */
configs({ directions: ['ltr'], modes: ['ios'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('action sheet: destructive states'), () => {
    // Turn off touch emulation so the hover styles apply in Mobile Chrome and Mobile Safari.
    test.use({
      hasTouch: false,
      isMobile: false,
    });

    test('should render all destructive button states', async ({ page }) => {
      await page.goto(`/src/components/action-sheet/test/states`, config);

      const actionSheetFixture = new ActionSheetFixture(page, screenshot);

      await actionSheetFixture.open('#destructive');

      const destructiveButton = page.locator('ion-action-sheet button.action-sheet-destructive').first();
      await destructiveButton.hover();

      await actionSheetFixture.screenshot('states-destructive');
    });
  });
});
