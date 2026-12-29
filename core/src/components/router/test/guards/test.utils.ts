import type { Page } from '@playwright/test';

/**
 * Selects a radio button from the radio group for configuring the
 * beforeEnter hook of the router.
 */
export const setBeforeEnterHook = async (page: Page, type: string) => {
  await page.click(`ion-radio-group#beforeEnter ion-radio[value=${type}]`);
};

/**
 * Selects a radio button from the radio group for configuring the
 * beforeLeave hook of the router.
 */
export const setBeforeLeaveHook = async (page: Page, type: string) => {
  await page.click(`ion-radio-group#beforeLeave ion-radio[value=${type}]`);
};

/**
 * Starts selecting `tab` and parks the selection in a `beforeEnter` guard
 * on the route of `component`, so the test can start another navigation
 * while it is pending. Call `releaseTabSelection` to let it continue.
 */
export const parkTabSelection = async (page: Page, component: string, tab: string) => {
  await page.evaluate(
    ([routeComponent, tabName]) => {
      const win = window as any;
      document.querySelector<HTMLIonRouteElement>(`ion-route[component="${routeComponent}"]`)!.beforeEnter = () =>
        new Promise((resolve) => (win.releaseGuard = resolve));
      win.parkedSelection = document.querySelector('ion-tabs')!.select(tabName);
    },
    [component, tab]
  );
  await page.waitForFunction(() => (window as any).releaseGuard !== undefined);
};

/**
 * Lets the guard parked by `parkTabSelection` allow its navigation and
 * resolves to the result of that selection.
 */
export const releaseTabSelection = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const win = window as any;
    win.releaseGuard(true);
    return win.parkedSelection;
  });

/**
 * Parks a selection of `tab`, cancels it by selecting `selectedTab` again, and
 * parks a second selection of `tab`. The guard of the first one then finishes,
 * so only the second one is still pending. Call `releaseTabSelection` to let
 * it continue.
 */
export const cancelAndParkTabSelection = async (page: Page, component: string, tab: string, selectedTab: string) => {
  await parkTabSelection(page, component, tab);
  await page.evaluate(async (tabName) => {
    const win = window as any;
    await document.querySelector('ion-tabs')!.select(tabName);
    win.cancelled = { release: win.releaseGuard, selection: win.parkedSelection };
    win.releaseGuard = undefined;
  }, selectedTab);
  await parkTabSelection(page, component, tab);
  await page.evaluate(() => {
    const { cancelled } = window as any;
    cancelled.release(true);
    return cancelled.selection;
  });
};

/**
 * Holds the next view update of `ion-tabs` until `window.releaseWrite()` is
 * called.
 */
const holdNextWrite = async (page: Page) => {
  await page.evaluate(() => {
    const win = window as any;
    const tabs = document.querySelector('ion-tabs')!;
    const setRouteId = tabs.setRouteId.bind(tabs);
    Object.defineProperty(tabs, 'setRouteId', {
      configurable: true,
      value: async (...args: Parameters<typeof setRouteId>) => {
        delete (tabs as any).setRouteId;
        await new Promise((resolve) => (win.releaseWrite = resolve));
        return setRouteId(...args);
      },
    });
  });
};

/**
 * Starts selecting `tab` and holds the selection once it is past its guards,
 * before `ion-tabs` shows the tab, so the test can start another navigation
 * while the view is updating. The selection is stored in `window.heldSelection`.
 * Call `window.releaseWrite()` to let the view update.
 */
export const holdTabSelectionWrite = async (page: Page, tab: string) => {
  await holdNextWrite(page);
  await page.evaluate((tabName) => {
    (window as any).heldSelection = document.querySelector('ion-tabs')!.select(tabName);
  }, tab);
  await page.waitForFunction(() => (window as any).releaseWrite !== undefined);
};

/**
 * Starts `router.push(path)` and holds it once it is past its guards, before
 * `ion-tabs` shows the tab. The push is stored in `window.pushed`. Call
 * `window.releaseWrite()` to let the view update.
 */
export const holdPushWrite = async (page: Page, path: string) => {
  await holdNextWrite(page);
  await page.evaluate((routePath) => {
    (window as any).pushed = document.querySelector('ion-router')!.push(routePath);
  }, path);
  await page.waitForFunction(() => (window as any).releaseWrite !== undefined);
};

/**
 * Starts `router.push(path)` and parks it in a `beforeEnter` guard on the
 * route of `component`, so the test can start another navigation while it
 * is pending. The push is stored in `window.pushed`. Call
 * `window.releasePush(true)` to let it continue.
 */
export const parkPush = async (page: Page, component: string, path: string) => {
  await page.evaluate(
    ([routeComponent, routePath]) => {
      const win = window as any;
      document.querySelector<HTMLIonRouteElement>(`ion-route[component="${routeComponent}"]`)!.beforeEnter = () =>
        new Promise((resolve) => (win.releasePush = resolve));
      win.pushed = document.querySelector('ion-router')!.push(routePath);
    },
    [component, path]
  );
  await page.waitForFunction(() => (window as any).releasePush !== undefined);
};
