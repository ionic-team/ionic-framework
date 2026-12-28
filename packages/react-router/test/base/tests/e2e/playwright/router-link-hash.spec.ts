import { test, expect } from '@playwright/test';

import { ionPageVisible, withTestingMode } from './utils/test-utils';

/**
 * Rendered hrefs must include the "#", or opening a link in a new tab requests a URL outside
 * the app. Only the end of the href is checked because React Router puts the document URL
 * before the "#" when the page has a <base> tag.
 */
const configs = [
  { title: 'without a basename', url: '/hash-router', prefix: '#' },
  { title: 'with a basename', url: '/hash-router?basename=/base', prefix: '#/base' },
];

configs.forEach(({ title, url, prefix }) => {
  test.describe(`Router Link Hash: ${title}`, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/32000',
      });

      await page.goto(`${withTestingMode(url)}${prefix}/one`);
      await ionPageVisible(page, 'hash-router-one');
    });

    test('routerLink should render an href with the hash', async ({ page }) => {
      await expect(page.locator('[data-testid="one-to-two"] a')).toHaveAttribute('href', new RegExp(`${prefix}/two$`));
    });

    test('modifier click on a routerLink should open the page in a new tab', async ({ page, context }) => {
      const newTabPromise = context.waitForEvent('page');
      await page.locator('[data-testid="one-to-two"]').click({ modifiers: ['ControlOrMeta'] });
      const newTab = await newTabPromise;

      await ionPageVisible(newTab, 'hash-router-two');
    });

    test('tab buttons should render an href with the hash', async ({ page }) => {
      await expect(page.locator('[data-testid="tab-two"] a')).toHaveAttribute('href', new RegExp(`${prefix}/two$`));
    });

    // The tab bar navigates with the href prop, so the hash must only be added to the rendered href.
    test('tab buttons should navigate without adding the hash twice', async ({ page }) => {
      await page.locator('[data-testid="tab-two"]').click();

      await ionPageVisible(page, 'hash-router-two');
      expect(new URL(page.url()).hash).toBe(`${prefix}/two`);
      await expect(page.locator('[data-testid="tab-two"]')).toHaveClass(/tab-selected/);
    });
  });
});
