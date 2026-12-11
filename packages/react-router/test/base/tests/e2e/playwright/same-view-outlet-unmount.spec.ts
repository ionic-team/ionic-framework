import { test, expect } from '@playwright/test';
import { ionPageVisible } from './utils/test-utils';

test.describe('Same View Outlet Unmount', () => {
  test('should not throw when the outlet unmounts during a same-view transition', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/31928',
    });

    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    // Not in testing mode: the clone of the leaving page is only made when the transition animates.
    await page.goto('/same-view-outlet-unmount/apple');
    await ionPageVisible(page, 'same-view-outlet-unmount-fruit');
    await expect(page.locator('#fruit')).toHaveText('apple');

    await page.locator('#push-then-unmount').click();
    await expect(page.locator('#outlet-state')).toHaveText('unmounted');

    // Give the page transition time to finish.
    await page.waitForTimeout(1000);

    expect(errors).toEqual([]);
  });
});
