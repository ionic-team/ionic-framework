import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import { parkTabSelection, releaseTabSelection, setBeforeEnterHook, setBeforeLeaveHook } from '../test.utils';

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
      // The router has finished its first navigation once the initial tab is shown.
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      // Wait until tab two's navigation is parked in its guard before selecting tab three.
      await parkTabSelection(page, 'tab-two', 'tab-two');

      const selectedThree = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-three'));
      const selectedTwo = await releaseTabSelection(page);

      expect(selectedTwo).toBe(false);
      expect(selectedThree).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });

    test('should cancel a tab selection waiting on a slow guard when router.push() starts', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      // The router has finished its first navigation once the initial tab is shown.
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await parkTabSelection(page, 'tab-two', 'tab-two');

      const pushed = await page.evaluate(() => document.querySelector('ion-router')!.push('/three'));
      const selectedTwo = await releaseTabSelection(page);

      expect(selectedTwo).toBe(false);
      expect(pushed).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });

    test('should cancel a tab selection waiting on a slow guard when the user goes back', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-three"]').click();
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await parkTabSelection(page, 'tab-two', 'tab-two');

      await page.goBack();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      const selectedTwo = await releaseTabSelection(page);

      expect(selectedTwo).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/');
    });

    test('should keep the selected tab when a guard redirects to it', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await setBeforeEnterHook(page, 'redirect');
      // Browsers start a new page with a different history length, so compare against the length before selecting.
      const historyLength = await page.evaluate(() => history.length);

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-two'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
      // The redirect replaces the current entry instead of adding one.
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
    });

    test('should cancel a pending tab selection when the selected tab is selected again', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      // The router has finished its first navigation once the initial tab is shown.
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      // Wait until tab two's navigation is parked in its guard before selecting tab one again.
      await parkTabSelection(page, 'tab-two', 'tab-two');
      const historyLength = await page.evaluate(() => history.length);

      const selectedOne = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-one'));
      const selectedTwo = await releaseTabSelection(page);

      expect(selectedTwo).toBe(false);
      expect(selectedOne).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/');
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
    });

    test('should show the page the user went back to when a newer tab selection is blocked', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await page.evaluate(() => {
        const win = window as any;
        // The test releases every call of the guard itself, so both navigations are pending at the same time.
        win.pendingGuards = [];
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-two"]')!.beforeLeave = () =>
          new Promise((resolve) => win.pendingGuards.push(resolve));
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-three"]')!.beforeEnter = () => false;
        history.back();
      });
      // Wait until the Back navigation is parked in tab two's beforeLeave before selecting tab three.
      await page.waitForFunction(() => (window as any).pendingGuards.length === 1);
      await page.evaluate(() => {
        (window as any).selectThree = document.querySelector('ion-tabs')!.select('tab-three');
      });
      await page.waitForFunction(() => (window as any).pendingGuards.length === 2);

      const selectedThree = await page.evaluate(() => {
        const win = window as any;
        win.pendingGuards.forEach((resolve: (value: boolean) => void) => resolve(true));
        return win.selectThree;
      });

      expect(selectedThree).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/');
    });

    test('should keep the newer tab selection when the Back guard it superseded resolves last', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await page.evaluate(() => {
        const win = window as any;
        win.pendingGuards = [];
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-two"]')!.beforeLeave = () =>
          new Promise((resolve) => win.pendingGuards.push(resolve));
        history.back();
      });
      // Wait until the Back navigation is parked in tab two's beforeLeave before selecting tab three.
      await page.waitForFunction(() => (window as any).pendingGuards.length === 1);
      await page.evaluate(() => {
        (window as any).selectThree = document.querySelector('ion-tabs')!.select('tab-three');
      });
      await page.waitForFunction(() => (window as any).pendingGuards.length === 2);

      // Release the tab selection first and the older Back navigation last.
      const { selectedThree, routeChangesAfterBack } = await page.evaluate(async () => {
        const win = window as any;
        win.pendingGuards[1](true);
        const result = await win.selectThree;
        let routeChanges = 0;
        document.querySelector('ion-router')!.addEventListener('ionRouteWillChange', () => routeChanges++);
        win.pendingGuards[0](true);
        // The released Back navigation settles in microtasks, so waiting one task lets it finish.
        await new Promise((resolve) => setTimeout(resolve));
        return { selectedThree: result, routeChangesAfterBack: routeChanges };
      });

      expect(selectedThree).toBe(true);
      expect(routeChangesAfterBack).toBe(0);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeHidden();
      await expect(page).toHaveURL(/#\/three$/);
    });
  });
});
