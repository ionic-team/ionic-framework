import { test, expect } from '@playwright/test';
import { ionPageVisible } from './utils/test-utils';

/**
 * Pushing a route in an `IonTabs` outlet that immediately redirects should
 * leave only the redirect target's outlet visible.
 *
 * - Path A: the redirect lands while the forward transition to the
 *   redirecting route is still running, which used to leave the empty
 *   Banana outlet visible on top of Apple.
 * - Path B: the redirect lands before the redirecting route's page
 *   registers, which used to leave the Orange outlet visible until #31827
 *   fixed it. The 0 ms test keeps it fixed.
 */
const ISSUE = 'https://github.com/ionic-team/ionic-framework/issues/31709';

test.describe('redirect from a pushed tab route', () => {
  test('should only show the Apple outlet after a redirect mid-transition', async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: 'issue', description: ISSUE });

    await page.goto('/redirect-stale-commit/apple');
    await ionPageVisible(page, 'redirect-apple');

    await page.locator('#tab-orange').click();
    await ionPageVisible(page, 'redirect-orange');
    await expect(page.locator('#apple-outlet')).toHaveClass(/ion-page-hidden/);

    await page.locator('#redirect-manual').click();

    // Click from inside the page so the redirect lands while both Orange and
    // Banana are shown.
    await page.evaluate(() => {
      return new Promise<void>((resolve) => {
        const check = () => {
          const banana = document.querySelector('#banana-outlet');
          const orange = document.querySelector('#orange-outlet');
          const button = document.querySelector('#redirect-now') as HTMLElement | null;
          if (
            banana !== null &&
            orange !== null &&
            button !== null &&
            !banana.classList.contains('ion-page-hidden') &&
            !orange.classList.contains('ion-page-hidden')
          ) {
            button.click();
            resolve();
          } else {
            requestAnimationFrame(check);
          }
        };
        check();
      });
    });

    await expect(page).toHaveURL(/\/redirect-stale-commit\/apple$/);
    await ionPageVisible(page, 'redirect-apple');

    // The stale forward commit used to show Banana again once it finished, so let it finish first.
    await page.waitForTimeout(500);
    await expect(page.locator('#banana-outlet:not(.ion-page-hidden)')).toHaveCount(0);
    await expect(page.locator('#orange-outlet')).toHaveClass(/ion-page-hidden/);
    await expect(page.locator('#apple-outlet')).not.toHaveClass(/ion-page-hidden/);
  });

  test('should only show the Apple outlet after a 0 ms redirect', async ({ page }, testInfo) => {
    testInfo.annotations.push({ type: 'issue', description: ISSUE });

    await page.goto('/redirect-stale-commit/apple');
    await ionPageVisible(page, 'redirect-apple');

    await page.locator('#tab-orange').click();
    await ionPageVisible(page, 'redirect-orange');

    await page.locator('#redirect-0ms').click();

    await expect(page).toHaveURL(/\/redirect-stale-commit\/apple$/);
    await ionPageVisible(page, 'redirect-apple');
    await expect(page.locator('#orange-outlet')).toHaveClass(/ion-page-hidden/);
    // The redirect can unmount the Banana outlet, so allow it to be gone.
    await expect(page.locator('#banana-outlet:not(.ion-page-hidden)')).toHaveCount(0);
    await expect(page.locator('#apple-outlet')).not.toHaveClass(/ion-page-hidden/);
  });
});
