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

    // The clone is only made when the transition animates, so no testing mode.
    await page.goto('/same-view-outlet-unmount/apple');
    await ionPageVisible(page, 'same-view-outlet-unmount-fruit');
    await expect(page.locator('#fruit')).toHaveText('apple');

    // The outlet is detached once it unmounts, so hold a handle to it.
    const outlet = await page.locator('[data-pageid="same-view-outlet-unmount"] ion-router-outlet').elementHandle();

    await page.locator('#push-then-unmount').click();
    await expect(page.locator('#outlet-state')).toHaveText('unmounted');

    // Give the page transition time to finish.
    await page.waitForTimeout(1000);

    expect(errors).toEqual([]);

    // The clone is gone, so only the entering page is left.
    expect(await outlet.evaluate((el) => el.querySelectorAll('.ion-page').length)).toBe(1);
  });
});
