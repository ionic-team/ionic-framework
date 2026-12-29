import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import { holdTabSelectionWrite, parkTabSelection, releaseTabSelection } from '../guards/test.utils';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('router: tabs: selection'), () => {
    test('should select the tab requested last when two tabs are selected at once', async ({ page }) => {
      // Tab two has a nested outlet, so reading its route takes longer than reading tab three's.
      await page.goto('/src/components/router/test/tabs#/two', config);
      await expect(page.locator('page-one')).toBeVisible();
      await page.click('#tab-button-tab-one');
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();

      const results = await page.evaluate(() => {
        const tabs = document.querySelector('ion-tabs')!;
        return Promise.all([tabs.select('tab-two'), tabs.select('tab-three')]);
      });

      expect(results).toEqual([false, true]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });

    test('should select the tab requested last when it reads its route slower than the earlier one', async ({
      page,
    }) => {
      // Tab two has a nested outlet, so the earlier tab-three selection finishes reading its route first and must still lose.
      await page.goto('/src/components/router/test/tabs#/two', config);
      await expect(page.locator('page-one')).toBeVisible();
      await page.click('#tab-button-tab-one');
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();

      const results = await page.evaluate(() => {
        const tabs = document.querySelector('ion-tabs')!;
        return Promise.all([tabs.select('tab-three'), tabs.select('tab-two')]);
      });

      expect(results).toEqual([false, true]);
      await expect(page.locator('page-one')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeHidden();
      expect(page.url()).toContain('#/two');
    });

    test('should not select a tab when router.push() starts while the selection reads its route', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs#/two', config);
      await expect(page.locator('page-one')).toBeVisible();
      await page.click('#tab-button-tab-one');
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();

      const results = await page.evaluate(async () => {
        // Hold tab two's nested outlet so the selection is still reading its route when push() starts.
        const outlet = document.querySelector<HTMLIonRouterOutletElement>('ion-tab[tab="tab-two"] ion-router-outlet')!;
        const getRouteId = outlet.getRouteId.bind(outlet);
        let release!: () => void;
        const released = new Promise<void>((resolve) => (release = resolve));
        let reading!: () => void;
        const read = new Promise<void>((resolve) => (reading = resolve));
        Object.defineProperty(outlet, 'getRouteId', {
          configurable: true,
          value: async () => {
            reading();
            await released;
            return getRouteId();
          },
        });

        const selection = document.querySelector('ion-tabs')!.select('tab-two');
        await read;
        const pushed = await document.querySelector('ion-router')!.push('/three');
        release();
        return [await selection, pushed];
      });

      expect(results).toEqual([false, true]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
    });

    test('should select the newer tab when it reads its route while the selected tab waits to be selected again', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/tabs#/two', config);
      await expect(page.locator('page-one')).toBeVisible();
      await page.click('#tab-button-tab-three');
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      const results = await page.evaluate(async () => {
        const win = window as any;
        const tabs = document.querySelector('ion-tabs')!;
        // Tab three waits for the tab one selection to update the view before it is selected again.
        const reselection = tabs.select('tab-three');

        // Hold tab two's nested outlet so the selection is still reading its route when tab one has updated the view.
        const outlet = document.querySelector<HTMLIonRouterOutletElement>('ion-tab[tab="tab-two"] ion-router-outlet')!;
        const getRouteId = outlet.getRouteId.bind(outlet);
        let release!: () => void;
        const released = new Promise<void>((resolve) => (release = resolve));
        let reading!: () => void;
        const read = new Promise<void>((resolve) => (reading = resolve));
        Object.defineProperty(outlet, 'getRouteId', {
          configurable: true,
          value: async () => {
            reading();
            await released;
            return getRouteId();
          },
        });

        const selection = tabs.select('tab-two');
        await read;
        win.releaseWrite();
        const reselected = await reselection;
        release();
        return [await win.heldSelection, reselected, await selection];
      });

      expect(results).toEqual([true, false, true]);
      await expect(page.locator('page-one')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeHidden();
      expect(page.url()).toContain('#/two');
    });

    test('should cancel a selection that reads its route when the selected tab is selected again', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs#/two', config);
      await expect(page.locator('page-one')).toBeVisible();
      // Show tab one through push() so the reselect can only cancel the selection that is reading its route.
      await page.evaluate(() => document.querySelector('ion-router')!.push('/'));
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();

      const results = await page.evaluate(async () => {
        // Hold tab two's nested outlet so the selection is still reading its route when tab one is selected again.
        const outlet = document.querySelector<HTMLIonRouterOutletElement>('ion-tab[tab="tab-two"] ion-router-outlet')!;
        const getRouteId = outlet.getRouteId.bind(outlet);
        let release!: () => void;
        const released = new Promise<void>((resolve) => (release = resolve));
        let reading!: () => void;
        const read = new Promise<void>((resolve) => (reading = resolve));
        Object.defineProperty(outlet, 'getRouteId', {
          configurable: true,
          value: async () => {
            reading();
            await released;
            return getRouteId();
          },
        });

        const tabs = document.querySelector('ion-tabs')!;
        const selection = tabs.select('tab-two');
        await read;
        const reselected = await tabs.select('tab-one');
        release();
        return [await selection, reselected];
      });

      expect(results).toEqual([false, false]);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/two');
    });

    test('should activate the redirect target when an ion-route-redirect matches a tab selection', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      // Browsers start a new page with a different history length, so compare against the length before selecting.
      const historyLength = await page.evaluate(() => history.length);

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-four'));

      expect(selected).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-four"]')).toBeHidden();
      await expect(page.locator('#tab-button-tab-three')).toHaveClass(/tab-selected/);
      expect(page.url()).toContain('#/three');
      // The redirect replaces the entry the selection added instead of adding a second one.
      expect(await page.evaluate(() => history.length)).toBe(historyLength + 1);

      await page.goBack();

      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      expect(page.url()).not.toContain('#/');
    });

    test('should add one history entry when router.push() matches an ion-route-redirect', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      const historyLength = await page.evaluate(() => history.length);

      const pushed = await page.evaluate(() => document.querySelector('ion-router')!.push('/four'));

      expect(pushed).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
      expect(await page.evaluate(() => history.length)).toBe(historyLength + 1);

      await page.goBack();

      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      expect(page.url()).not.toContain('#/');
    });

    test('should not add a history entry when an ion-route-redirect leads to the selected tab', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      const historyLength = await page.evaluate(() => history.length);

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-four'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
    });

    test('should select a tab whose name has upper case letters', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('TabFive'));

      expect(selected).toBe(true);
      await expect(page.locator('ion-tab[tab="TabFive"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeHidden();
      expect(page.url()).toContain('#/five');
    });

    test('should select a tab whose first child route has a required param', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-six'));

      expect(selected).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-six"]')).toBeVisible();
      expect(page.url()).toMatch(/#\/six$/);
    });

    test('should select a tab whose route has a param again after leaving it', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      await page.evaluate(() => document.querySelector('ion-router')!.push('/user/5'));
      await expect(page.locator('ion-tab[tab="tab-user"]')).toBeVisible();
      await page.click('#tab-button-tab-one');
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-user'));

      expect(selected).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-user"]')).toBeVisible();
      expect(page.url()).toMatch(/#\/user\/5$/);
    });

    test('should explain a missing route param when a tab with a param route was never visited', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      const warnings: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'warning') {
          warnings.push(msg.text());
        }
      });

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-user'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-user"]')).toBeHidden();
      expect(warnings.some((w) => w.includes('required param is missing'))).toBe(true);
    });

    test('should not select a tab that has no matching route', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      const warnings: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'warning') {
          warnings.push(msg.text());
        }
      });

      const selected = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-unrouted'));

      expect(selected).toBe(false);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-unrouted"]')).toBeHidden();
      expect(page.url()).toContain('#/three');
      expect(warnings.some((w) => w.includes('No matching URL') && w.includes('Add an ion-route'))).toBe(true);
      // no-router would turn routing off for every tab in this ion-tabs, so it is not suggested here.
      expect(warnings.some((w) => w.includes('No matching URL') && w.includes('no-router'))).toBe(false);
    });

    test('should keep a pending tab selection when a tab with no matching route is selected', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      // The router has finished its first navigation once the initial tab is shown.
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      // Wait until tab three's navigation is parked in its guard before selecting the unrouted tab.
      await parkTabSelection(page, 'tab-three', 'tab-three');

      const selectedUnrouted = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-unrouted'));
      const selectedThree = await releaseTabSelection(page);

      expect(selectedUnrouted).toBe(false);
      expect(selectedThree).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
    });

    test('should not select a tab when the tabs are outside the routed outlets', async ({ page }) => {
      await page.goto('/src/components/router/test/tabs', config);
      const warnings: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'warning') {
          warnings.push(msg.text());
        }
      });

      const selected = await page.evaluate(() =>
        document.querySelector<HTMLIonTabsElement>('#unrouted-tabs')!.select('outside-two')
      );

      expect(selected).toBe(false);
      expect(
        await page.evaluate(() => document.querySelector<HTMLIonTabsElement>('#unrouted-tabs')!.getSelected())
      ).toBeUndefined();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      expect(warnings.some((w) => w.includes('not part of the routed outlet tree') && w.includes('no-router'))).toBe(
        true
      );
    });
  });
});
