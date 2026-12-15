import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('searchbar: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 36px;
          }
        </style>
        <ion-searchbar value="My Text" show-cancel-button="always" show-clear-button="always"></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      await expect(searchbar).toHaveScreenshot(screenshot(`searchbar-scale`));
    });
    test('should scale text on larger font sizes in a toolbar', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 36px;
          }
        </style>
        <ion-header>
          <ion-toolbar>
            <ion-searchbar value="My Text" show-cancel-button="always" show-clear-button="always"></ion-searchbar>
          </ion-toolbar>
        </ion-header>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      await expect(searchbar).toHaveScreenshot(screenshot(`searchbar-scale-toolbar`));
    });
  });
});

const searchbarMarkup = `
  <main>
    <ion-searchbar value="Value" show-cancel-button="always" show-clear-button="always"></ion-searchbar>
    <ion-searchbar aria-label="Search products" placeholder="Products"></ion-searchbar>
    <ion-searchbar disabled="true"></ion-searchbar>
  </main>
`;

/**
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('searchbar: accessibility tree'), () => {
    test('should expose the search field and its buttons', async ({ page }) => {
      await page.setContent(searchbarMarkup, config);

      // The search icon should not be announced
      // TODO(FW-7891): the aria-label should name the field, not the search landmark (#31492)
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - search:
            - searchbox "search text": Value
            - button "reset"
            - button "Cancel"
          - search "Search products":
            - searchbox "search text"
          - search:
            - searchbox "search text" [disabled]
      `);
    });
  });
});

/**
 * This behavior does not vary across directions.
 * In md, the cancel button is a back arrow rendered before the field.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('searchbar: accessibility tree'), () => {
    test('should expose the search field and its buttons', async ({ page }) => {
      await page.setContent(searchbarMarkup, config);

      // The search icon should not be announced
      // TODO(FW-7891): the aria-label should name the field, not the search landmark (#31492)
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - search:
            - searchbox "search text": Value
            - button "Cancel"
            - button "reset"
          - search "Search products":
            - searchbox "search text"
          - search:
            - searchbox "search text" [disabled]
      `);
    });
  });
});
