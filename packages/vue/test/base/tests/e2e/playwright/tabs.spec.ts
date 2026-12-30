import { test, expect, withAnimations } from './utils/test-base';
import { ionPageVisible, ionPageHidden, ionPageDoesNotExist, tabClick } from './utils/test-utils';

test.describe('Tabs', () => {
  test('browser back from preserved child page should sync URL and display', async ({ page }) => {
    // After navigating into a tab's child, switching tabs, then switching back
    // (which re-activates the preserved child page), pressing the browser back
    // button must leave URL and displayed page in sync.
    await page.goto('/tabs/tab1');
    await ionPageVisible(page, 'tab1');

    await page.locator('div.ion-page[data-pageid=tab1] #child-one').click();
    await ionPageHidden(page, 'tab1');
    await ionPageVisible(page, 'tab1childone');

    await tabClick(page, 'tab2');
    await ionPageHidden(page, 'tab1childone');
    await ionPageVisible(page, 'tab2');

    await tabClick(page, 'tab1');
    await ionPageHidden(page, 'tab2');
    await ionPageVisible(page, 'tab1childone');

    await page.goBack();

    await ionPageDoesNotExist(page, 'tab1childone');
    await ionPageVisible(page, 'tab1');
    await expect(page).toHaveURL(/\/tabs\/tab1(\?|$)/);
    await expect(page.locator('ion-tab-button#tab-button-tab1')).toHaveClass(/tab-selected/);

    // After the URL sync, tab navigation should still work: switching to
    // tab2 and back to tab1 must restore the tab1 root cleanly.
    await tabClick(page, 'tab2');
    await ionPageVisible(page, 'tab2');

    await tabClick(page, 'tab1');
    await ionPageVisible(page, 'tab1');
  });
});

test.describe('Tabs: returning before the leave transition ends', () => {
  test('should keep the tabs page when pushing it again while going back', async ({ page }) => {
    await page.goto(withAnimations('/?ionic:mode=ios'));
    await ionPageVisible(page, 'home');
    await page.evaluate(() => (window as any).debugRouter.push('/tabs/tab1'));
    // The home page is hidden once the tabs page has finished transitioning in.
    await ionPageHidden(page, 'home');

    await page.evaluate(async () => {
      const router = (window as any).debugRouter;
      router.back();
      await new Promise((resolve) => setTimeout(resolve, 150));
      router.push('/tabs/tab1');
    });

    await ionPageHidden(page, 'home');
    await ionPageVisible(page, 'tabs');
    await ionPageVisible(page, 'tab1');
  });
});

test.describe('Tabs: without IonRouterOutlet', () => {
  let logs: string[];

  const logCount = (text: string) => logs.filter((log) => log === text).length;

  test.beforeEach(async ({ page }) => {
    logs = [];
    page.on('console', (msg) => logs.push(msg.text()));

    await page.goto('/tabs-basic');
  });

  test('should fire tab change events for the first tab on load', async ({ page }) => {
    await expect(page.locator('#did-change-active-tab')).toHaveText('tab1');
    await expect.poll(() => logCount('ionTabsWillChange tab1')).toBe(1);
    await expect.poll(() => logCount('ionTabsDidChange tab1')).toBe(1);
  });

  test('should fire tab change events once after the tab switches', async ({ page }) => {
    await expect(page.locator('ion-tab-button#tab-button-tab1')).toHaveClass(/tab-selected/);

    await tabClick(page, 'tab2');

    await expect(page.locator('#did-change-active-tab')).toHaveText('tab2');
    await expect.poll(() => logCount('ionTabsWillChange tab2')).toBe(1);
    await expect.poll(() => logCount('ionTabsDidChange tab2')).toBe(1);
  });

  test('should fire tab change events when a tab is selected from code', async ({ page }) => {
    await expect(page.locator('ion-tab-button#tab-button-tab1')).toHaveClass(/tab-selected/);

    await page.locator('#select-tab3').click();

    await expect(page.locator('#did-change-active-tab')).toHaveText('tab3');
    await expect.poll(() => logCount('ionTabsWillChange tab3')).toBe(1);
    await expect.poll(() => logCount('ionTabsDidChange tab3')).toBe(1);

    await tabClick(page, 'tab1');

    await expect(page.locator('#did-change-active-tab')).toHaveText('tab1');
    // Once on load and once for the click back to tab1
    await expect.poll(() => logCount('ionTabsWillChange tab1')).toBe(2);
    await expect.poll(() => logCount('ionTabsDidChange tab1')).toBe(2);
  });
});
