import { test, expect } from '@playwright/test';
import { ionPageVisible, ionPageDoesNotExist, withTestingMode } from './utils/test-utils';

test.describe('Replace Params', () => {
  test('replaced views with params should be unmounted and fresh on revisit', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/25640',
    });

    await page.goto(withTestingMode('/replace-params/step1'));
    await ionPageVisible(page, 'replace-params-step1');

    await page.locator('#go-step2-first').click();
    await ionPageVisible(page, 'replace-params-step2');
    await expect(page.locator('[data-testid="step2-param"]')).toHaveText('first');

    await page.locator('#go-step3').click();
    await ionPageVisible(page, 'replace-params-step3');
    await expect(page.locator('[data-testid="step3-param"]')).toHaveText('first');

    // Record mount ID to verify we get a fresh component later
    const firstMountId = await page.locator('[data-testid="step3-mount-id"]').textContent();

    await page.locator('#go-step4').click();
    await ionPageVisible(page, 'replace-params-step4');

    await page.locator('#go-to-step1').click();
    await ionPageVisible(page, 'replace-params-step1');

    await page.locator('#go-step2-second').click();

    // Wait for the old page to go away before validating there's only one
    await expect(page.locator('[data-pageid="replace-params-step2"].ion-page-hidden')).toHaveCount(0);
    await ionPageVisible(page, 'replace-params-step2');
    await expect(page.locator('[data-testid="step2-param"]')).toHaveText('second');

    // Wait for previously replaced views to be fully removed from the DOM
    await ionPageDoesNotExist(page, 'replace-params-step4');
    await ionPageDoesNotExist(page, 'replace-params-step3');

    // Critical assertion: step3 should show 'second' params, not stale 'first'
    await page.locator('#go-step3').click();
    await ionPageVisible(page, 'replace-params-step3');
    await expect(page.locator('[data-testid="step3-param"]')).toHaveText('second');

    // Verify it's a fresh component instance, not the cached one
    const secondMountId = await page.locator('[data-testid="step3-mount-id"]').textContent();
    expect(secondMountId).not.toBe(firstMountId);
  });

  test('should keep the old view mounted and show a fresh one when the old params are still in history', async ({
    page,
  }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/31815',
    });

    await page.goto(withTestingMode('/replace-params/step1'));
    await ionPageVisible(page, 'replace-params-step1');

    await page.locator('#go-step2-first').click();
    await ionPageVisible(page, 'replace-params-step2');
    await page.locator('#go-step3').click();
    await ionPageVisible(page, 'replace-params-step3');
    const firstMountId = await page.locator('[data-testid="step3-mount-id"]').textContent();

    await page.locator('#go-step4').click();
    await ionPageVisible(page, 'replace-params-step4');

    // A plain push keeps step3/first in the back history
    await page.locator('#push-to-step1').click();
    await ionPageVisible(page, 'replace-params-step1');

    await page.locator('[data-pageid="replace-params-step1"] #go-step2-second').click();
    const visibleStep2 = page.locator('[data-pageid="replace-params-step2"]:not(.ion-page-hidden)');
    await expect(visibleStep2.locator('[data-testid="step2-param"]')).toHaveText('second');
    await visibleStep2.locator('#go-step3').click();

    const step3Pages = page.locator('[data-pageid="replace-params-step3"]');
    const visibleStep3 = page.locator('[data-pageid="replace-params-step3"]:not(.ion-page-hidden)');
    await expect(visibleStep3.locator('[data-testid="step3-param"]')).toHaveText('second');
    await expect(visibleStep3.locator('[data-testid="step3-mount-id"]')).not.toHaveText(firstMountId!);

    // Wait past the deferred unmount so a pending cleanup has run.
    await page.waitForTimeout(500);
    await expect(step3Pages).toHaveCount(2);
    const hiddenStep3 = page.locator('[data-pageid="replace-params-step3"].ion-page-hidden');
    await expect(hiddenStep3.locator('[data-testid="step3-param"]')).toHaveText('first');
    await expect(hiddenStep3).toHaveAttribute('aria-hidden', 'true');
  });

  test('simple replace chain should clean up replaced views', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/25640',
    });

    await page.goto(withTestingMode('/replace-params/step1'));
    await ionPageVisible(page, 'replace-params-step1');

    await page.locator('#go-step2-first').click();
    await ionPageVisible(page, 'replace-params-step2');
    await ionPageDoesNotExist(page, 'replace-params-step1');

    await page.locator('#go-step3').click();
    await ionPageVisible(page, 'replace-params-step3');
    await ionPageDoesNotExist(page, 'replace-params-step2');
  });
});
