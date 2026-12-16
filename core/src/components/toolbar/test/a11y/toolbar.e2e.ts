import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toolbar: accessibility tree'), () => {
    test('should expose the title and the buttons', async ({ page }) => {
      await page.setContent(
        `
        <ion-header>
          <ion-toolbar>
            <ion-buttons slot="start">
              <ion-menu-button auto-hide="false"></ion-menu-button>
            </ion-buttons>
            <ion-title>Inbox</ion-title>
            <ion-buttons slot="end">
              <ion-button aria-label="Search">
                <ion-icon slot="icon-only" name="search" aria-hidden="true"></ion-icon>
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
      `,
        config
      );

      await expect(page.locator('ion-header')).toMatchAriaSnapshot(`
        - banner:
          - /children: deep-equal
          - button "menu"
          - text: Inbox
          - button "Search"
      `);
    });
  });
});
