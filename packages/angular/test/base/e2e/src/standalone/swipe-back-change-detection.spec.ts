import { expect, test, type Page } from '@playwright/test';
import { ionPageVisible, ionPageHidden } from '../../utils/test-utils';

/**
 * Starts a swipe to go back and holds it halfway across the screen.
 */
const holdSwipeBackHalfway = async (page: Page) => {
  const viewport = page.viewportSize()!;
  const y = viewport.height / 2;

  await page.mouse.move(5, y);
  await page.mouse.down();
  await page.mouse.move(viewport.width / 2, y, { steps: 10 });
};

test.describe('Swipe Back Change Detection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/standalone/swipe-back-change-detection?ionic:mode=ios');
  });

  test('should render the current state of the previous page while the swipe is held', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/31851',
    });

    const main = page.locator('app-swipe-back-change-detection-main');

    await ionPageVisible(page, 'app-swipe-back-change-detection-main');
    await expect(main.locator('#count')).toHaveText('0');
    await expect(main.locator('#ionViewWillEnter')).toHaveText('1');

    await page.locator('#swipe-back-change-detection-details').click();
    await ionPageVisible(page, 'app-swipe-back-change-detection-details');
    await ionPageHidden(page, 'app-swipe-back-change-detection-main');

    // Change state that the hidden main page renders.
    await page.locator('#increment').click();
    await page.locator('#increment').click();

    await holdSwipeBackHalfway(page);

    // The main page is revealed behind the swipe and should already show the new state.
    await expect(main.locator('#count')).toHaveText('2');
    await expect(main.locator('#ionViewWillEnter')).toHaveText('2');

    await page.mouse.up();
  });
});
