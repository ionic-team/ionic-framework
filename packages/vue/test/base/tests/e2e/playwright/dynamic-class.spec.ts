import { test, expect } from './utils/test-base';
import { ionBackClick, ionPageHidden, ionPageVisible } from './utils/test-utils';

test.describe('Dynamic class on IonPage', () => {
  test('should keep the back button visible and the previous page hidden', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/29923',
    });

    await page.goto('/dynamic-class/a');
    await ionPageVisible(page, 'dynamic-class-a');

    await page.locator('[data-pageid="dynamic-class-a"] #go-to-b').click();
    await ionPageVisible(page, 'dynamic-class-b');
    await ionPageHidden(page, 'dynamic-class-a');

    const pageA = page.locator('[data-pageid="dynamic-class-a"]');
    const pageB = page.locator('[data-pageid="dynamic-class-b"]');
    await expect(pageB.locator('ion-back-button')).toBeVisible();

    await pageB.locator('#toggle-class').click();
    await expect(pageA).toHaveClass(/dynamic-class/);
    await expect(pageB).toHaveClass(/dynamic-class/);

    await expect(pageB.locator('ion-back-button')).toBeVisible();
    await expect(pageA).toBeHidden();

    await ionBackClick(page, 'dynamic-class-b');
    await ionPageVisible(page, 'dynamic-class-a');
  });
});
