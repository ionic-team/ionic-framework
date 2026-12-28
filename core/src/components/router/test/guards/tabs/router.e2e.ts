import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import {
  cancelAndParkTabSelection,
  holdPushWrite,
  holdTabSelectionWrite,
  parkPush,
  parkTabSelection,
  releaseTabSelection,
  setBeforeEnterHook,
  setBeforeLeaveHook,
} from '../test.utils';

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

    test('should keep the selected tab when it is selected again while another tab is updating the view', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');
      await page.evaluate(() => {
        (window as any).selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
      });

      const results = await page.evaluate(async () => {
        const win = window as any;
        win.releaseWrite();
        return Promise.all([win.heldSelection, win.selectedTwo]);
      });

      expect(results).toEqual([true, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should select the last tab when switching back and forth while another tab is updating the view', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      const historyLength = await page.evaluate(() => {
        const win = window as any;
        const tabs = document.querySelector('ion-tabs')!;
        const length = history.length;
        win.firstTwo = tabs.select('tab-two');
        win.secondOne = tabs.select('tab-one');
        return length;
      });
      // Wait until the second tab one selection is past its guards, so both of them update the view.
      await page.waitForFunction((length) => history.length > length, historyLength);

      const results = await page.evaluate(async () => {
        const win = window as any;
        const lastTwo = document.querySelector('ion-tabs')!.select('tab-two');
        win.releaseWrite();
        return Promise.all([win.heldSelection, win.firstTwo, win.secondOne, lastTwo]);
      });

      // The second tab one selection finds that tab already showing, so it resolves to false.
      expect(results).toEqual([true, false, false, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeHidden();
      expect(page.url()).toContain('#/two');
    });

    test('should keep the selected tab when it is selected again while one tab is updating the view and another waits on its guards', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');
      await parkTabSelection(page, 'tab-three', 'tab-three');
      await page.evaluate(() => {
        (window as any).selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
      });

      const results = await page.evaluate(async () => {
        const win = window as any;
        win.releaseWrite();
        win.releaseGuard(true);
        return Promise.all([win.heldSelection, win.parkedSelection, win.selectedTwo]);
      });

      expect(results).toEqual([true, false, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should keep the selected tab when it is selected again after a guard blocks a newer selection', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      const results = await page.evaluate(async () => {
        const win = window as any;
        const tabs = document.querySelector('ion-tabs')!;
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-three"]')!.beforeEnter = () => false;
        const selectedThree = await tabs.select('tab-three');
        const selectedTwo = tabs.select('tab-two');
        win.releaseWrite();
        return Promise.all([win.heldSelection, selectedThree, selectedTwo]);
      });

      expect(results).toEqual([true, false, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should keep the selected tab when it is selected again after a guard blocks a Back navigation', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      const results = await page.evaluate(async () => {
        const win = window as any;
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-three"]')!.beforeEnter = () => false;
        // The history is tab three, tab two, tab one, so this goes back to tab three.
        const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
        history.go(-2);
        await popped;
        // The guard blocks in microtasks, so waiting one task lets it finish.
        await new Promise((resolve) => setTimeout(resolve));
        const selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
        win.releaseWrite();
        return Promise.all([win.heldSelection, selectedTwo]);
      });

      expect(results).toEqual([true, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should keep the selected tab when it is selected again twice while one tab is updating the view and another waits on its guards', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');
      await parkTabSelection(page, 'tab-three', 'tab-three');

      const results = await page.evaluate(async () => {
        const win = window as any;
        const tabs = document.querySelector('ion-tabs')!;
        const first = tabs.select('tab-two');
        const second = tabs.select('tab-two');
        win.releaseWrite();
        win.releaseGuard(true);
        return Promise.all([win.heldSelection, win.parkedSelection, first, second]);
      });

      // The second selection of tab two takes over from the first one.
      expect(results).toEqual([true, false, false, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should not undo a Back navigation past its guards when a guard blocks a newer navigation', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs#/three', config);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      const results = await page.evaluate(async () => {
        const win = window as any;
        const router = document.querySelector('ion-router')!;
        // Back to tab three passes its guards and waits for the tab one selection to finish updating the view.
        const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
        history.go(-2);
        await popped;
        await new Promise((resolve) => setTimeout(resolve));
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-one"]')!.beforeEnter = () => false;
        const pushed = await router.push('/');
        const selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
        win.releaseWrite();
        return Promise.all([win.heldSelection, pushed, selectedTwo]);
      });

      expect(results).toEqual([true, false, false]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
    });

    test('should cancel a pending tab selection when an earlier selection shows its tab and that tab is selected again', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-three');
      await parkTabSelection(page, 'tab-one', 'tab-one');
      await page.evaluate(() => {
        const win = window as any;
        win.releaseWrite();
        return win.heldSelection;
      });
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();

      const selectedThree = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-three'));
      const selectedOne = await releaseTabSelection(page);

      expect([selectedThree, selectedOne]).toEqual([false, false]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
    });

    test('should cancel the newer selection of a tab after an earlier cancelled one finishes its guards', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await cancelAndParkTabSelection(page, 'tab-one', 'tab-one', 'tab-two');

      const selectedTwo = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-two'));
      const selectedOne = await releaseTabSelection(page);

      expect([selectedTwo, selectedOne]).toEqual([false, false]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should drop a repeated selection of a tab after an earlier cancelled one finishes its guards', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await cancelAndParkTabSelection(page, 'tab-one', 'tab-one', 'tab-two');
      // Any guard that runs from here on belongs to the repeated selection.
      const repeated = await page.evaluate(async () => {
        let guardRan = false;
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-one"]')!.beforeEnter = () => {
          guardRan = true;
          return true;
        };
        const selected = await document.querySelector('ion-tabs')!.select('tab-one');
        return { selected, guardRan };
      });

      expect(repeated).toEqual({ selected: false, guardRan: false });
      expect(await releaseTabSelection(page)).toBe(true);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
    });

    test('should select a tab again after its pending selection was cancelled', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await parkTabSelection(page, 'tab-two', 'tab-two');

      const selectedOne = await page.evaluate(() => document.querySelector('ion-tabs')!.select('tab-one'));
      // The cancelled selection is still parked in its guard when tab two is selected again.
      const selectedTwoAgain = await page.evaluate(() => {
        document.querySelector<HTMLIonRouteElement>('ion-route[component="tab-two"]')!.beforeEnter = () => true;
        return document.querySelector('ion-tabs')!.select('tab-two');
      });
      const selectedTwo = await releaseTabSelection(page);

      expect([selectedTwo, selectedOne, selectedTwoAgain]).toEqual([false, false, true]);
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      expect(page.url()).toContain('#/two');
    });

    test('should not cancel a router.push() that starts while the selected tab waits to be selected again', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      // Tab two waits for the tab one selection to update the view before it is selected again.
      await page.evaluate(() => {
        (window as any).selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
      });
      // Park the push in tab three's guard, so it is still pending when tab one has updated the view.
      await parkPush(page, 'tab-three', '/three');

      const results = await page.evaluate(async () => {
        const win = window as any;
        win.releaseWrite();
        await win.selectedTwo;
        win.releasePush(true);
        return Promise.all([win.heldSelection, win.pushed, win.selectedTwo]);
      });

      expect(results).toEqual([true, true, false]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
    });

    test('should not undo a router.push() that passes its guards while the selected tab waits to be selected again', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdTabSelectionWrite(page, 'tab-one');

      // Tab two waits for the tab one selection to update the view before it is selected again.
      await page.evaluate(() => {
        (window as any).selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
      });
      // Tab three has no guard, so the push updates the view right after the tab one selection.
      await page.evaluate(() => {
        (window as any).pushed = document.querySelector('ion-router')!.push('/three');
      });

      const results = await page.evaluate(async () => {
        const win = window as any;
        win.releaseWrite();
        return Promise.all([win.heldSelection, win.pushed, win.selectedTwo]);
      });

      expect(results).toEqual([true, true, false]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
    });

    test('should not undo a router.push() that is updating the view when the selected tab is selected again', async ({
      page,
    }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await page.locator('ion-tab-button[tab="tab-two"]').click();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeVisible();
      await holdPushWrite(page, '/');
      // Tab three waits on its guard, so selecting tab two again cancels it while the push updates the view.
      await parkTabSelection(page, 'tab-three', 'tab-three');
      await page.evaluate(() => {
        (window as any).selectedTwo = document.querySelector('ion-tabs')!.select('tab-two');
      });

      const results = await page.evaluate(async () => {
        const win = window as any;
        win.releaseWrite();
        win.releaseGuard(true);
        return Promise.all([win.pushed, win.parkedSelection, win.selectedTwo]);
      });

      expect(results).toEqual([true, false, false]);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await expect(page.locator('ion-tab[tab="tab-two"]')).toBeHidden();
      expect(page.url()).not.toContain('#/two');
    });

    test('should not cancel router.push() when the selected tab is selected again', async ({ page }) => {
      await page.goto('/src/components/router/test/guards/tabs', config);
      await expect(page.locator('ion-tab[tab="tab-one"]')).toBeVisible();
      await parkTabSelection(page, 'tab-two', 'tab-two');

      // Park the push in tab three's guard too, so it is still pending when tab one is selected again.
      await parkPush(page, 'tab-three', '/three');

      await page.evaluate(() => {
        (window as any).selectedOne = document.querySelector('ion-tabs')!.select('tab-one');
      });
      await page.evaluate(() => (window as any).releasePush(true));
      const selectedTwo = await releaseTabSelection(page);
      const results = await page.evaluate(() => Promise.all([(window as any).pushed, (window as any).selectedOne]));

      expect([selectedTwo, ...results]).toEqual([false, true, false]);
      await expect(page.locator('ion-tab[tab="tab-three"]')).toBeVisible();
      expect(page.url()).toContain('#/three');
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
