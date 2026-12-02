import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('nav-link: basic'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/nav-link/test/basic', config);
    });

    test('should push the component when clicking slotted content with a forward direction', async ({ page }) => {
      const pageOne = page.locator('page-one');
      const pageTwo = page.locator('page-two');

      await page.locator('page-one button.next').click();
      await page.waitForChanges();

      await expect(pageTwo).toBeVisible();
      await expect(pageOne).not.toBeVisible();
    });

    test('should pop the page when clicking slotted content with a back direction', async ({ page }) => {
      const pageOne = page.locator('page-one');
      const pageTwo = page.locator('page-two');

      await page.locator('page-one button.next').click();
      await page.waitForChanges();

      await expect(pageTwo).toBeVisible();

      await page.locator('page-two button.back').click();
      await page.waitForChanges();

      await expect(pageOne).toBeVisible();
      await expect(pageTwo).toHaveCount(0);
    });
  });
});
