import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('tab-bar: accessibility tree'), () => {
    test('should expose the tabs and the selected tab', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-tab-bar selected-tab="home">
            <ion-tab-button tab="home">
              <ion-icon name="home"></ion-icon>
              <ion-label>Home</ion-label>
            </ion-tab-button>
            <ion-tab-button tab="search">
              <ion-icon name="search"></ion-icon>
              <ion-label>Search</ion-label>
              <ion-badge>3</ion-badge>
            </ion-tab-button>
            <ion-tab-button tab="settings" disabled="true">
              <ion-icon name="settings"></ion-icon>
              <ion-label>Settings</ion-label>
            </ion-tab-button>
          </ion-tab-bar>
        </main>
      `,
        config
      );

      /**
       * A tab's content is presentational, so screen readers only read its
       * name. The icons inside the tabs are left out of the snapshot.
       */
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - tablist:
            - /children: equal
            - tab "Home" [selected]
            - tab "Search 3" [selected=false]
            - tab "Settings" [disabled] [selected=false]
      `);
    });
  });
});
