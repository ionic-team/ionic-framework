import { expect } from '@playwright/test';
import { configs, test, dragElementBy } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes and directions.
 */
configs({ directions: ['ltr'], modes: ['ios'] }).forEach(({ title, config }) => {
  test.describe(title('toast: swipe gesture with top position'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('src/components/toast/test/swipe-gesture', config);
    });
    test('should swipe up to dismiss', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#top');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#top-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, -30);

      await ionToastDidDismiss.next();
    });
    test('should swipe up to dismiss with anchor', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#top-anchor');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#top-anchor-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, -30);

      await ionToastDidDismiss.next();
    });
  });
  test.describe(title('toast: swipe gesture with bottom position'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('src/components/toast/test/swipe-gesture', config);
    });
    test('should swipe down to dismiss', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#bottom');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#bottom-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, 30);

      await ionToastDidDismiss.next();
    });
    test('should swipe down to dismiss with anchor', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#bottom-anchor');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#bottom-anchor-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, 30);

      await ionToastDidDismiss.next();
    });
    test('should emit ionToastWillDismiss before the swipe animation finishes', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/28540',
      });

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const toast = page.locator('ion-toast#bottom-toast');
      await toast.evaluate((el: HTMLIonToastElement) => {
        el.addEventListener('ionToastWillDismiss', () => {
          const wrapper = el.shadowRoot!.querySelector('.toast-wrapper')!;
          (window as any).wrapperPlayStates = wrapper.getAnimations().map((animation) => animation.playState);
        });
      });

      await page.locator('#bottom').click();
      await ionToastDidPresent.next();

      await dragElementBy(toast.locator('.toast-wrapper'), page, 0, 30);
      await ionToastDidDismiss.next();

      const playStates = await page.evaluate(() => (window as any).wrapperPlayStates);
      expect(playStates).toContain('running');
    });
  });
  test.describe(title('toast: swipe gesture with middle position'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('src/components/toast/test/swipe-gesture', config);
    });
    test('should swipe down to dismiss', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#middle');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#middle-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, 100);

      await ionToastDidDismiss.next();
    });
    test('should swipe up to dismiss', async ({ page }) => {
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      const presentButton = page.locator('#middle');
      await presentButton.click();

      await ionToastDidPresent.next();

      const toastWrapper = page.locator('ion-toast#middle-toast .toast-wrapper');
      await dragElementBy(toastWrapper, page, 0, -100);

      await ionToastDidDismiss.next();
    });
  });
});
