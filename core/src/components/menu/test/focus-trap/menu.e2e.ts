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
    test('should return focus to the element that opened the menu when it closes', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionDidClose = await page.spyOnEvent('ionDidClose');

      const openMenuButton = page.locator('#open-menu-button');
      await openMenuButton.focus();
      await page.keyboard.press('Enter');
      await ionDidOpen.next();

      await expect(page.locator('#menu')).toBeFocused();

      await page.locator('#close-menu-button').click();
      await ionDidClose.next();

      await expect(openMenuButton).toBeFocused();
    });

    test('should return focus to ion-menu-button when the menu closes', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionDidClose = await page.spyOnEvent('ionDidClose');

      const menuButton = page.locator('#menu-button button');
      await menuButton.focus();
      await page.keyboard.press('Enter');
      await ionDidOpen.next();

      const menu = page.locator('#menu');
      await expect(menu).toBeFocused();

      await menu.evaluate((el: HTMLIonMenuElement) => el.close());
      await ionDidClose.next();

      await expect(menuButton).toBeFocused();
    });

    test('should not move focus if the app focused another element when the menu closed', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');
      const ionDidClose = await page.spyOnEvent('ionDidClose');

      const openMenuButton = page.locator('#open-menu-button');
      await openMenuButton.focus();
      await page.keyboard.press('Enter');
      await ionDidOpen.next();

      await page.evaluate(() => {
        const menu = document.querySelector('ion-menu')!;
        menu.addEventListener(
          'ionDidClose',
          () => {
            const menuButton = document.querySelector('#menu-button')!;
            menuButton.shadowRoot!.querySelector('button')!.focus();
          },
          { once: true }
        );
      });

      await page.locator('#close-menu-button').click();
      await ionDidClose.next();

      await expect(page.locator('#menu-button button')).toBeFocused();
    });
  });

  test.describe(title('menu: focus trap wrapping'), () => {
    test.beforeEach(({ skip }) => {
      skip.browser('firefox', 'Firefox incorrectly allows keyboard focus to move to ion-content');
    });

    const openMenu = async (page: E2EPage, content: string, { withBefore = true } = {}) => {
      // #outside lets Tab leave the menu and run the trap.
      // #before is optional, so Shift+Tab is tested with and without an element before the menu.
      await page.setContent(
        `
        <ion-app>
          ${withBefore ? '<button id="before">Before</button>' : ''}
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

    [
      { name: 'something', withBefore: true },
      { name: 'nothing', withBefore: false },
    ].forEach(({ name, withBefore }) => {
      test(`should wrap Shift+Tab from the menu to the last element when ${name} comes before the menu`, async ({
        page,
        pageUtils,
      }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'FW-8187',
        });

        await openMenu(page, '<button id="first">First</button><button id="last">Last</button>', { withBefore });
        await expect(page.locator('ion-menu')).toBeFocused();

        await pageUtils.pressKeys('Shift+Tab');

        await expect(page.locator('#last')).toBeFocused();
      });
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

    test('should wrap Shift+Tab to a link item that is the last element', async ({ page, pageUtils }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8188',
      });

      await openMenu(page, '<button id="first">First</button><ion-item href="#b" id="link">B</ion-item>');
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#link a')).toBeFocused();
    });

    test('should wrap Shift+Tab to a radio group that is the last element', async ({ page, pageUtils }) => {
      await openMenu(
        page,
        `
        <button id="first">First</button>
        <ion-radio-group value="a">
          <ion-radio value="a">A</ion-radio>
        </ion-radio-group>
      `
      );
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('ion-radio')).toBeFocused();
    });

    test('should skip a last item that cannot take focus when Shift+Tab wraps', async ({
      page,
      pageUtils,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      // The disabled checkbox is not matched by the focusable query, so its item is the last match.
      await openMenu(
        page,
        `
        <button id="first">First</button>
        <button id="last">Last</button>
        <ion-item>
          <ion-checkbox disabled>Agree</ion-checkbox>
        </ion-item>
      `
      );
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#last')).toBeFocused();
    });

    test('should skip content that is not rendered when Shift+Tab wraps', async ({ page, pageUtils }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      // The closed inline modal and the collapsed accordion content are not rendered, so their buttons are skipped.
      await openMenu(
        page,
        `
        <button id="first">First</button>
        <ion-accordion-group>
          <ion-accordion>
            <ion-item slot="header" id="header">Header</ion-item>
            <div slot="content"><button id="collapsed">Collapsed</button></div>
          </ion-accordion>
        </ion-accordion-group>
        <ion-modal>
          <ion-content><button id="inside">Inside</button></ion-content>
        </ion-modal>
      `
      );
      await expect(page.locator('ion-menu')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#header button')).toBeFocused();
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
