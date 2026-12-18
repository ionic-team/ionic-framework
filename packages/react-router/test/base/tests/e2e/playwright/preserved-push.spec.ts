import { test, expect } from '@playwright/test';
import { ionPageVisible, withTestingMode } from './utils/test-utils';

/**
 * Regression test for ionic-team/ionic-framework#31952: a page left by going
 * back is preserved so the browser's forward button can restore its state.
 * Pushing that route again is a new navigation and must mount a fresh page.
 */
test.describe('pushing a route preserved on pop', () => {
  test('should mount a fresh page when the route is pushed again after going back', async ({ page }) => {
    await page.goto(withTestingMode('/preserved-push/a'));
    await ionPageVisible(page, 'preserved-push-a');

    await page.locator('#go-to-b').click();
    await ionPageVisible(page, 'preserved-push-b');
    await page.locator('#increment').click();
    await page.locator('#increment').click();
    await expect(page.locator('#count')).toHaveText('count: 2');

    await page.locator('#go-back').click();
    await ionPageVisible(page, 'preserved-push-a');

    await page.locator('#go-to-b').click();
    await ionPageVisible(page, 'preserved-push-b');
    await expect(page.locator('#count')).toHaveText('count: 0');
    await expect(page.locator('div.ion-page[data-pageid="preserved-push-b"]')).toHaveCount(1);
  });

  test('should restore the preserved page with its state on browser forward', async ({ page }) => {
    await page.goto(withTestingMode('/preserved-push/a'));
    await ionPageVisible(page, 'preserved-push-a');

    await page.locator('#go-to-b').click();
    await ionPageVisible(page, 'preserved-push-b');
    await page.locator('#increment').click();
    await expect(page.locator('#count')).toHaveText('count: 1');

    await page.goBack();
    await ionPageVisible(page, 'preserved-push-a');

    await page.goForward();
    await ionPageVisible(page, 'preserved-push-b');
    await expect(page.locator('#count')).toHaveText('count: 1');
  });
});
