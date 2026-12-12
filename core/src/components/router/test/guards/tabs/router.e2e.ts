import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import { setBeforeEnterHook, setBeforeLeaveHook } from '../test.utils';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('router: guards: tabs'), () => {
    test('should not select a tab when its beforeEnter guard blocks the navigation', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await setBeforeEnterHook(page, 'block');

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-two'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      await expect(page.locator('ion-tab-button[tab="tab-one"]')).toHaveClass(/tab-selected/);
      expect(page.url()).not.toContain('#/two');
    });

    test('should not leave a tab when its beforeLeave guard blocks the navigation', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs#/two', config);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await setBeforeLeaveHook(page, 'block');

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-one'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeHidden();
      await expect(page.locator('ion-tab-button[tab="tab-two"]')).toHaveClass(/tab-selected/);
      expect(page.url()).toContain('#/two');
    });

    test('should activate the redirect target when a guard redirects a tab selection', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await setBeforeEnterHook(page, 'redirect');

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-two'));

      expect(selected).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      await expect(page.locator('ion-tab-button[tab="tab-three"]')).toHaveClass(/tab-selected/);
      expect(page.url()).toContain('#/three');
    });

    test('should select the newer tab when an earlier selection is waiting on a slow guard', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.evaluate(() => {
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-two"]')!.beforeEnter = () =>
          new Promise((resolve) => setTimeout(() => resolve(true), 500));
      });

      const [selectedTwo, selectedThree] = await page.evaluate(() => {
        const tabs = document.querySelector('ion-tabs')!;
        return Promise.all([tabs.select('tab-two'), tabs.select('tab-three')]);
      });

      expect(selectedTwo).toBe(false);
      expect(selectedThree).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });

    test('should cancel a tab selection waiting on a slow guard when the user goes back', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-three"]').click();
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await page.evaluate(() => {
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-two"]')!.beforeEnter = () =>
          new Promise((resolve) => setTimeout(() => resolve(true), 500));
      });

      const selectedTwo = await page.evaluate(() => {
        const selection = document.querySelector('ion-tabs')!.select('tab-two');
        history.back();
        return selection;
      });

      expect(selectedTwo).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/');
    });

    test('should keep the selected tab when a guard redirects to it', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await setBeforeEnterHook(page, 'redirect');

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-two'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });
  });
});
