import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ title, screenshot, config }) => {
  test.describe(title('toast: stacked layout'), () => {
    test('should render stacked toast', async ({ page }) => {
      await page.goto('/src/components/toast/test/layout', config);
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      await page.click('#stacked');
      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast .toast-wrapper');
      await expect(toastWrapper).toHaveScreenshot(screenshot(`toast-stacked`));
    });

    test('should render stacked toast with long message', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30908',
      });

      await page.goto('/src/components/toast/test/layout', config);
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      await page.click('#stacked-long-message');
      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast .toast-wrapper');
      await expect(toastWrapper).toHaveScreenshot(screenshot(`toast-stacked-long-message`));
    });
  });
});

/**
 * This behavior does not vary across directions
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toast: icon-only button'), () => {
    ['baseline', 'stacked'].forEach((layout) => {
      test(`should not shrink next to a long text button in ${layout} layout`, async ({ page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/27578',
        });

        await page.setContent(`<ion-toast layout="${layout}" message="Saved"></ion-toast>`, config);

        const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
        const toast = page.locator('ion-toast');
        const iconButton = toast.locator('.toast-button-icon-only');

        const setTextButton = async (text: string) => {
          await toast.evaluate((el: HTMLIonToastElement, text) => {
            el.buttons = [{ text }, { icon: 'close', role: 'cancel' }];
          }, text);
          await page.waitForChanges();
        };

        await setTextButton('View');
        await toast.evaluate((el: HTMLIonToastElement) => el.present());
        await ionToastDidPresent.next();

        const { width } = (await iconButton.boundingBox())!;

        await setTextButton('Show all of the details of this message in a new page');

        expect((await iconButton.boundingBox())!.width).toBeCloseTo(width, 1);
      });
    });

    test('should shrink to fit when there are only icon-only buttons in stacked layout', async ({ page }) => {
      await page.setContent(`<ion-toast layout="stacked" message="Saved"></ion-toast>`, config);

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const toast = page.locator('ion-toast');

      await toast.evaluate((el: HTMLIonToastElement) => {
        el.buttons = Array(12).fill({ icon: 'close' });
        return el.present();
      });
      await ionToastDidPresent.next();

      const wrapper = (await toast.locator('.toast-wrapper').boundingBox())!;
      const firstButton = (await toast.locator('.toast-button').first().boundingBox())!;

      expect(firstButton.x).toBeGreaterThanOrEqual(wrapper.x);
    });
  });
});
