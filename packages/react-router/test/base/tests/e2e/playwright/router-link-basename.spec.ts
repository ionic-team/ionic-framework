import { test, expect } from '@playwright/test';

import { ionPageVisible, withTestingMode } from './utils/test-utils';

/**
 * Rendered hrefs must include the router's basename, or opening a link in a new tab
 * requests a URL outside the app. The root-splat-sibling app is used because it is served
 * under its own basename.
 */
test.describe('Router Link Basename', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/32000',
    });

    await page.goto(withTestingMode('/root-splat-sibling/feed'));
    await ionPageVisible(page, 'root-splat-sibling-feed');
  });

  test('routerLink should render an href with the basename', async ({ page }) => {
    await expect(page.locator('[data-testid="open-detail"] a')).toHaveAttribute('href', '/root-splat-sibling/feed/12');
  });

  test('modifier click on a routerLink should open the page in a new tab', async ({ page, context }) => {
    const newTabPromise = context.waitForEvent('page');
    await page.locator('[data-testid="open-detail"]').click({ modifiers: ['ControlOrMeta'] });
    const newTab = await newTabPromise;

    await ionPageVisible(newTab, 'root-splat-sibling-detail');
    await expect(newTab).toHaveURL(/\/root-splat-sibling\/feed\/12$/);
  });

  test('tab buttons should render an href with the basename', async ({ page }) => {
    // The active tab's href also carries the current query string.
    await expect(page.locator('[data-testid="tab-feed"] a')).toHaveAttribute(
      'href',
      /^\/root-splat-sibling\/feed(\?|$)/
    );
    await expect(page.locator('[data-testid="tab-profile"] a')).toHaveAttribute('href', '/root-splat-sibling/profile');
  });

  // The tab bar navigates and matches the selected tab with the href prop, so the basename
  // must only be added to the rendered href.
  test('tab buttons should navigate without adding the basename twice', async ({ page }) => {
    await page.locator('[data-testid="tab-profile"]').click();

    await ionPageVisible(page, 'root-splat-sibling-profile');
    await expect(page).toHaveURL(/^https?:\/\/[^/]+\/root-splat-sibling\/profile$/);
    await expect(page.locator('[data-testid="tab-profile"]')).toHaveClass(/tab-selected/);
  });
});
