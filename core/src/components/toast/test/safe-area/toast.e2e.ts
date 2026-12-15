import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This runs in both directions to verify that each inset stays on
 * its physical side in RTL, since the safe areas do not flip.
 */
configs({ modes: ['ios', 'md', 'ionic-md'] }).forEach(({ title, config }) => {
  test.describe(title('toast: side safe area'), () => {
    test.beforeEach(async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8008',
      });

      /**
       * Matches the iPhone Duo outer display in portrait, where the
       * status bar column is reported as an 84px right inset.
       */
      await page.setViewportSize({ width: 466, height: 678 });
    });

    test('should keep a middle toast out of the right safe area', async ({ page }) => {
      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }
          </style>

          <ion-toast position="middle" message="Your settings have been saved."></ion-toast>
        `,
        config
      );

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const toast = page.locator('ion-toast');

      await toast.evaluate((el: HTMLIonToastElement) => el.present());
      await ionToastDidPresent.next();

      const box = (await toast.locator('.toast-wrapper').boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(466 - 84);
    });

    ['top', 'bottom'].forEach((position) => {
      test(`should keep a ${position} toast out of the left safe area`, async ({ page }) => {
        await page.setContent(
          `
            <style>
              :root {
                --ion-safe-area-left: 84px;
              }
            </style>

            <ion-toast position="${position}" message="Your settings have been saved."></ion-toast>
          `,
          config
        );

        const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
        const toast = page.locator('ion-toast');

        await toast.evaluate((el: HTMLIonToastElement) => el.present());
        await ionToastDidPresent.next();

        const box = (await toast.locator('.toast-wrapper').boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(84);
      });
    });

    test('should fill the space between the side insets when start and end are unitless zero', async ({ page }) => {
      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }

            ion-toast {
              --start: 0;
              --end: 0;
              --max-width: 100%;
            }
          </style>

          <ion-toast position="bottom" message="Your settings have been saved."></ion-toast>
        `,
        config
      );

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const toast = page.locator('ion-toast');

      await toast.evaluate((el: HTMLIonToastElement) => el.present());
      await ionToastDidPresent.next();

      const box = (await toast.locator('.toast-wrapper').boundingBox())!;
      expect(box.x).toBe(0);
      expect(box.width).toBe(466 - 84);
    });
  });
});
