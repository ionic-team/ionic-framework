import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions since the
 * safe area insets are applied to the physical left and right.
 */
configs({ directions: ['ltr'], modes: ['ios', 'md', 'ionic-md'] }).forEach(({ title, config }) => {
  test.describe(title('action sheet: side safe area'), () => {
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

    test('should keep the buttons out of the right safe area', async ({ page }) => {
      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }
          </style>

          <ion-action-sheet header="Header"></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.buttons = ['Share', { text: 'Cancel', role: 'cancel' }];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const buttons = actionSheet.locator('.action-sheet-button');
      for (const button of await buttons.all()) {
        const box = (await button.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(466 - 84);
      }
    });

    test('should keep the buttons out of the left safe area', async ({ page }) => {
      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-left: 84px;
            }
          </style>

          <ion-action-sheet header="Header"></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.buttons = ['Share', { text: 'Cancel', role: 'cancel' }];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const buttons = actionSheet.locator('.action-sheet-button');
      for (const button of await buttons.all()) {
        const box = (await button.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(84);
      }
    });

    test('should keep a content-sized width between the side insets', async ({ page }) => {
      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }

            ion-action-sheet.custom-width {
              --width: fit-content;
            }
          </style>

          <ion-action-sheet class="custom-width"></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.buttons = ['Share'];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const box = (await actionSheet.locator('.action-sheet-wrapper').boundingBox())!;
      expect(box.width).toBeLessThan(466 - 84);
      expect(box.x + box.width).toBeLessThanOrEqual(466 - 84);
    });

    test('should stay between the side insets when the max width is removed', async ({ page }) => {
      /**
       * Matches the iPhone Duo outer display in landscape, where the
       * default max width would otherwise keep the action sheet clear.
       */
      await page.setViewportSize({ width: 678, height: 466 });

      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }

            ion-action-sheet.custom-width {
              --max-width: none;
            }
          </style>

          <ion-action-sheet class="custom-width" header="Header"></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.buttons = ['Share', { text: 'Cancel', role: 'cancel' }];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const box = (await actionSheet.locator('.action-sheet-wrapper').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(678 - 84);
    });

    test('should center between the side insets when limited by the max width', async ({ page }) => {
      /**
       * Matches the iPhone Duo outer display in landscape, where the
       * action sheet is narrower than the space between the insets.
       */
      await page.setViewportSize({ width: 678, height: 466 });

      await page.setContent(
        `
          <style>
            :root {
              --ion-safe-area-right: 84px;
            }
          </style>

          <ion-action-sheet header="Header"></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.buttons = ['Share', { text: 'Cancel', role: 'cancel' }];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const box = (await actionSheet.locator('.action-sheet-wrapper').boundingBox())!;
      expect(box.width).toBe(500);
      expect(box.x + box.width / 2).toBe((678 - 84) / 2);
    });
  });
});
