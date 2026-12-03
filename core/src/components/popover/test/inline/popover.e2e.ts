import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

import { closePopover, openPopover } from '../test.utils';

/**
 * this behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('popover: inline'), async () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/popover/test/inline', config);
    });
    test('should open using isOpen and event props', async ({ page }) => {
      await testPopover(page, 'props');
    });

    test('should open using present method', async ({ page }) => {
      await testPopover(page, 'method');
    });
  });

  test.describe(title('popover: inline parent removal'), async () => {
    test('should dismiss when the element it was declared in is removed', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31858',
      });

      await page.setContent(
        `
        <ion-app>
          <div id="container">
            <button id="trigger">Open</button>
            <ion-popover trigger="trigger">
              <ion-content>Popover content</ion-content>
            </ion-popover>
          </div>
        </ion-app>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const ionPopoverDidDismiss = await page.spyOnEvent('ionPopoverDidDismiss');
      const popover = page.locator('ion-popover');

      await page.click('#trigger');
      await ionPopoverDidPresent.next();
      await expect(popover).toBeVisible();

      await page.locator('#container').evaluate((el: HTMLElement) => el.remove());

      const dismissEvent = await ionPopoverDidDismiss.next();
      expect(dismissEvent.detail.role).toBe('parent-removed');
      await expect(popover).toBeHidden();
      await expect(page.locator('body')).not.toHaveClass(/backdrop-no-scroll/);
    });
  });
});

const testPopover = async (page: E2EPage, buttonID: string) => {
  const popover = page.locator('ion-popover');

  await openPopover(page, buttonID);
  await expect(popover).toBeVisible();

  await closePopover(page);
  await expect(popover).not.toBeVisible();

  // ensure popover can be opened multiple times
  await openPopover(page, buttonID);
  await expect(popover).toBeVisible();
};
