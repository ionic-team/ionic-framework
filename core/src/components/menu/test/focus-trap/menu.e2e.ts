import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * Trapping focus is not dependent on mode/direction
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('menu: focus trap'), () => {
    test.beforeEach(async ({ page, skip }) => {
      await page.goto(`/src/components/menu/test/focus-trap`, config);

      skip.browser('firefox', 'Firefox incorrectly allows keyboard focus to move to ion-content');
    });

    test('should trap focus with overlays', async ({ page, browserName }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#open-menu-button');
      await ionDidOpen.next();

      const menu = page.locator('#menu');
      await expect(menu).toBeFocused();

      const openModalButton = page.locator('#open-modal-button');
      await openModalButton.click();
      await ionModalDidPresent.next();

      const modal = page.locator('#modal');
      await expect(modal).toBeFocused();

      await modal.evaluate(async (el: HTMLIonModalElement) => {
        await el.dismiss();
      });
      await ionModalDidDismiss.next();

      // Safari focuses the body after the modal is dismissed
      if (browserName !== 'webkit') {
        await expect(openModalButton).toBeFocused();
      }
    });

    test('should trap focus with content inside overlays', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#open-menu-button');
      await ionDidOpen.next();

      const menu = page.locator('#menu');
      await expect(menu).toBeFocused();

      await page.click('#open-modal-button');
      await ionModalDidPresent.next();

      const modal = page.locator('#modal');
      await expect(modal).toBeFocused();
    });

    test('should work with swipe gestures after modal is dismissed', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#open-menu-button');
      await ionDidOpen.next();

      const menu = page.locator('#menu');
      await expect(menu).toBeFocused();

      await page.click('#open-modal-button');
      await ionModalDidPresent.next();

      const modal = page.locator('#modal');

      await modal.evaluate(async (el: HTMLIonModalElement) => {
        await el.dismiss();
      });
      await ionModalDidDismiss.next();

      await page.mouse.move(30, 168);
      await page.mouse.down();

      await page.mouse.move(384, 168);
      await page.mouse.up();

      await page.waitForChanges();

      await expect(menu).toHaveClass(/show-menu/);
    });
  });

  test.describe(title('menu: focus trap wrapping'), () => {
    test.beforeEach(({ skip }) => {
      skip.browser('firefox', 'Firefox incorrectly allows keyboard focus to move to ion-content');
    });

    const openMenu = async (page: E2EPage, content: string) => {
      // Focusable elements on both sides of the menu, so Tab and Shift+Tab leave it and trigger the trap.
      await page.setContent(
        `
        <ion-app>
          <button id="before">Before</button>
          <ion-menu content-id="main">
            <ion-content>${content}</ion-content>
          </ion-menu>
          <div class="ion-page" id="main">
            <ion-content>
              <button id="outside">Outside</button>
            </ion-content>
          </div>
        </ion-app>
      `,
        config
      );

      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      await page.locator('ion-menu').evaluate((el: HTMLIonMenuElement) => el.open());
      await ionDidOpen.next();
    };

    test('should wrap Tab from the last element to the first', async ({ page, pageUtils }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await openMenu(page, '<button id="first">First</button><button id="last">Last</button>');

      await page.locator('#last').focus();
      await pageUtils.pressKeys('Tab');

      await expect(page.locator('#first')).toBeFocused();
    });

    test('should wrap Shift+Tab from the start of the menu to the last element', async ({ page, pageUtils }) => {
      await openMenu(page, '<button id="first">First</button><button id="last">Last</button>');

      await page.locator('#first').focus();
      // The menu itself is a tab stop before its first element.
      await pageUtils.pressKeys('Shift+Tab');
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');
      await expect(page.locator('#last')).toBeFocused();
    });

    test('should wrap Shift+Tab to the last element right after the menu opens', async ({
      page,
      pageUtils,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await openMenu(page, '<button id="first">First</button><button id="last">Last</button>');
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#last')).toBeFocused();
    });

    test('should skip an item wrapping a checkbox and wrap Tab to the checkbox', async ({
      page,
      pageUtils,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await openMenu(
        page,
        `
        <ion-item>
          <ion-checkbox>Agree</ion-checkbox>
        </ion-item>
        <button id="last">Last</button>
      `
      );

      await page.locator('#last').focus();
      await pageUtils.pressKeys('Tab');

      await expect(page.locator('ion-checkbox')).toBeFocused();
    });
  });
});
