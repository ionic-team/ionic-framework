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

  /**
   * Only the ionPage outlet was broken: it kept ion-page-invisible because
   * nothing in the modal transitions it. The plain outlet is a guard.
   */
  for (const { name, trigger } of [
    { name: 'an IonRouterOutlet', trigger: '#openModal' },
    { name: 'an IonRouterOutlet with ionPage', trigger: '#openIonPageModal' },
  ]) {
    test(`should navigate within ${name} inside a modal`, async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-6444',
      });

      await page.goto(withTestingMode('/overlays/modal-outlet'));
      await ionPageVisible(page, 'modal-outlet');

      await page.locator(trigger).click();
      await expect(page.locator('ion-modal.show-modal')).toBeVisible();
      await expect(page.locator('ion-modal ion-router-outlet')).not.toHaveClass(/ion-page-invisible/);
      await ionPageVisible(page, 'modal-outlet-one');

      await page.locator('#goToTwo').click();
      await ionPageVisible(page, 'modal-outlet-two');
      await ionPageHidden(page, 'modal-outlet-one');
      await ionPageVisible(page, 'modal-outlet');

      await page.locator('#goBackToOne').click();
      await ionPageVisible(page, 'modal-outlet-one');
      await ionPageVisible(page, 'modal-outlet');
    });
  }
});
