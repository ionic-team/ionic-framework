import { test, expect } from '@playwright/test';
import { ionPageHidden, ionPageVisible, withTestingMode } from './utils/test-utils';

test.describe('Overlays', () => {
  test('should remove the overlay when going back to the previous route', async ({ page }) => {
    // Requires navigation history to perform a pop
    await page.goto(withTestingMode('/'));
    await page.goto(withTestingMode('/overlays'));

    await page.locator('#openModal').click();

    await expect(page.locator('ion-modal')).toBeAttached();

    await page.locator('#goBack').click();

    await expect(page.locator('ion-modal')).not.toBeAttached();
  });

  test('should remove the overlay when pushing to a new route', async ({ page }) => {
    await page.goto(withTestingMode('/overlays'));

    await page.locator('#openModal').click();

    await expect(page.locator('ion-modal')).toBeAttached();

    await page.locator('#push').click();

    await expect(page.locator('ion-modal')).not.toBeAttached();
  });

  test('should remove the overlay when replacing the route', async ({ page }) => {
    await page.goto(withTestingMode('/overlays'));

    await page.locator('#openModal').click();

    await expect(page.locator('ion-modal')).toBeAttached();

    await page.locator('#replace').click();

    await expect(page.locator('ion-modal')).not.toBeAttached();
  });

  test('should hide the page after a modal with an IonPage was dismissed', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'FW-6444',
    });

    await page.goto(withTestingMode('/overlays/modal-ionpage'));
    await ionPageVisible(page, 'modal-ionpage');

    await page.locator('#openModal').click();
    await expect(page.locator('ion-modal')).toHaveClass(/show-modal/);
    await page.locator('#closeModal').click();
    await expect(page.locator('ion-modal')).toHaveClass(/overlay-hidden/);

    await page.locator('#push').click();

    await ionPageVisible(page, 'home');
    await ionPageHidden(page, 'modal-ionpage');
  });
});
