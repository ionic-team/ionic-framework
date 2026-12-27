import { test, expect } from '@playwright/test';

test.describe('Overlay Controllers', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/standalone/overlay-controllers');
  });

  test('should present an alert', async ({ page }) => {
    await page.locator('button#open-alert').click();

    await expect(page.locator('ion-alert')).toBeVisible();
  });

  test('should run alert button handlers in the Angular zone when the app uses Zone.js', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/29071',
    });

    await page.locator('button#open-alert-handler').click();
    await expect(page.locator('ion-alert')).toBeVisible();

    await page.locator('ion-alert .alert-button').click();
    await expect(page.locator('ion-alert')).toBeHidden();

    const { zoneChangeDetection, inAngularZone } = await page.evaluate(() => (window as any).alertHandlerZone);
    expect(inAngularZone).toBe(zoneChangeDetection);
  });

  test('should present a loading indicator', async ({ page }) => {
    await page.locator('button#open-loading').click();

    await expect(page.locator('ion-loading')).toBeVisible();
  });

  test('should present a modal', async ({ page }) => {
    await page.locator('button#open-modal').click();

    await expect(page.locator('ion-modal app-dialog-content')).toBeVisible();
  });

  test('should present a popover', async ({ page }) => {
    await page.locator('button#open-popover').click();

    await expect(page.locator('ion-popover app-dialog-content')).toBeVisible();
  });
});
