import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('menu: a11y'), () => {
    test('menu should not have accessibility violations', async ({ page }) => {
      await page.goto(`/src/components/menu/test/a11y`, config);

      const menu = page.locator('ion-menu');
      const button = page.locator('#open-menu');

      await button.click();
      await expect(menu).toBeVisible();

      await expect(menu).toHaveAttribute('role', 'navigation');

      const heading = page.locator('ion-menu h1');
      await expect(heading).toHaveText('Open Menu');

      /**
       * Disable the 'scrollable-region-focusable' rule because this test
       * is missing the required `ion-app` wrapper component. The `ion-app`
       * wrapper provides the necessary focus management that allows the
       * menu content to be focusable.
       */
      const results = await new AxeBuilder({ page }).disableRules('scrollable-region-focusable').analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('menu: accessibility tree'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <ion-menu content-id="main">
            <ion-header>
              <ion-toolbar>
                <ion-title>Menu</ion-title>
              </ion-toolbar>
            </ion-header>
            <ion-content>
              <ion-list>
                <ion-item button="true">Settings</ion-item>
              </ion-list>
            </ion-content>
          </ion-menu>
          <div class="ion-page" id="main">
            <ion-header>
              <ion-toolbar>
                <ion-buttons slot="start">
                  <ion-menu-button></ion-menu-button>
                </ion-buttons>
                <ion-title>Inbox</ion-title>
              </ion-toolbar>
            </ion-header>
            <ion-content>
              <p>Messages</p>
            </ion-content>
          </div>
        </ion-app>
      `,
        config
      );
    });

    test('should expose only the main content when the menu is closed', async ({ page }) => {
      await expect(page.locator('ion-app')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - banner:
          - button "menu"
          - text: Inbox
        - main:
          - paragraph: Messages
      `);
    });

    test('should expose only the menu when it is open', async ({ page }) => {
      const ionDidOpen = await page.spyOnEvent('ionDidOpen');

      await page.locator('ion-menu').evaluate((el: HTMLIonMenuElement) => el.open());
      await ionDidOpen.next();

      await expect(page.locator('ion-app')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - navigation "menu":
          - text: Menu
          - list:
            - listitem:
              - button "Settings"
      `);
    });
  });
});
