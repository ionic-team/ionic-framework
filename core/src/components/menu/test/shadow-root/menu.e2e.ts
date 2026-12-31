import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('menu: shadow root'), () => {
    test('should find content that is in the same shadow root', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/29856',
      });

      await page.setContent(`<ion-app></ion-app>`, config);

      await page.locator('ion-app').evaluate((app) => {
        const host = document.createElement('div');
        host.attachShadow({ mode: 'open' }).innerHTML = `
          <ion-menu content-id="main">
            <ion-content class="ion-padding">Menu Content</ion-content>
          </ion-menu>

          <div id="main">
            <ion-menu-toggle>
              <ion-button>Open Menu</ion-button>
            </ion-menu-toggle>
          </div>
        `;
        app.appendChild(host);
      });
      await page.waitForChanges();

      await expect(page.locator('#main')).toHaveClass(/menu-content/);

      const ionDidOpen = await page.spyOnEvent('ionDidOpen');

      await page.locator('ion-button').click();
      await ionDidOpen.next();

      await expect(page.locator('ion-menu')).toHaveClass(/show-menu/);
    });

    test('should find content that is outside of the shadow root', async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <div class="ion-page" id="main">
            <ion-content class="ion-padding">Content</ion-content>
          </div>
        </ion-app>
      `,
        config
      );

      await page.locator('ion-app').evaluate((app) => {
        const host = document.createElement('div');
        host.attachShadow({ mode: 'open' }).innerHTML = `
          <ion-menu content-id="main">
            <ion-content class="ion-padding">Menu Content</ion-content>
          </ion-menu>
        `;
        app.appendChild(host);
      });
      await page.waitForChanges();

      await expect(page.locator('#main')).toHaveClass(/menu-content/);
    });
  });
});
