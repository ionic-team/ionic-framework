import { test, expect } from '@playwright/test';

test.describe('RTL', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/standalone/rtl');
  });

  test.describe('platform isRTL method', () => {
    test('should default to the document direction when no element is given', async ({ page }) => {
      await expect(page.locator('#document-result')).toHaveText('false');
    });

    test('should use dir of nearest parent of given element', async ({ page }) => {
      await expect(page.locator('#right-label-result')).toHaveText('true');
    });

    test('should use the closest dir when ancestors disagree', async ({ page }) => {
      await expect(page.locator('#left-label-result')).toHaveText('false');
    });
  });
});
