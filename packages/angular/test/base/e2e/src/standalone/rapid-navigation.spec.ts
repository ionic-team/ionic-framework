import { expect, test } from '@playwright/test';
import { ionPageHidden, ionPageVisible } from '../../utils/test-utils';

test.describe('Rapid Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/standalone/rapid-navigation?ionic:mode=ios');
  });

  test('should only show the current page after navigating during page transitions', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/31650',
    });

    const pages = page.locator('app-rapid-navigation-page');

    await expect(pages.locator('.page-name')).toHaveText(['a']);

    await page.locator('#navigate-rapidly').click();

    // Each of the 5 navigations finishes its transition.
    await expect(page.locator('#transitions-finished')).toHaveText('5', { timeout: 10000 });
    await expect(page).toHaveURL(/\/standalone\/rapid-navigation\/c$/);

    await expect(pages.locator('.page-name')).toHaveText(['a', 'b', 'c']);
    await ionPageVisible(page, 'app-rapid-navigation-page:has(.page-name:text-is("c"))');
    await ionPageHidden(page, 'app-rapid-navigation-page:has(.page-name:text-is("a"))');
    await ionPageHidden(page, 'app-rapid-navigation-page:has(.page-name:text-is("b"))');
  });
});
