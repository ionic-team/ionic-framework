import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('header: a11y'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.goto(`/src/components/header/test/a11y`, config);

      const headers = page.locator('ion-header');
      await expect(headers.first()).toHaveAttribute('role', 'banner');
      await expect(headers.last()).toHaveAttribute('role', 'none');

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('should have the banner role', async ({ page }) => {
      await page.setContent(
        `
        <ion-header></ion-header>
      `,
        config
      );
      const header = page.locator('ion-header');

      await expect(header).toHaveAttribute('role', 'banner');
    });

    test('should have no role in menu', async ({ page }) => {
      await page.setContent(
        `
        <ion-menu>
          <ion-header></ion-header>
        </ion-menu>
      `,
        config
      );
      const header = page.locator('ion-header');

      await expect(header).toHaveAttribute('role', 'none');
    });

    test('should allow for custom role', async ({ page }) => {
      await page.setContent(
        `
        <ion-header role="complementary"></ion-header>
      `,
        config
      );
      const header = page.locator('ion-header');

      await expect(header).toHaveAttribute('role', 'complementary');
    });

    test('should allow for custom role in menu', async ({ page }) => {
      await page.setContent(
        `
        <ion-menu>
          <ion-header role="complementary"></ion-header>
        </ion-menu>
      `,
        config
      );
      const header = page.locator('ion-header');

      await expect(header).toHaveAttribute('role', 'complementary');
    });
  });
});

/**
 * Collapsible large titles only apply to the iOS mode.
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('header: accessibility tree'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <div class="ion-page">
            <ion-header>
              <ion-toolbar>
                <ion-title>Inbox</ion-title>
              </ion-toolbar>
            </ion-header>
            <ion-content fullscreen="true">
              <ion-header collapse="condense" id="large-title-header">
                <ion-toolbar>
                  <ion-title size="large">Inbox</ion-title>
                </ion-toolbar>
              </ion-header>
              <div style="height: 2000px">Messages</div>
            </ion-content>
          </div>
        </ion-app>
      `,
        config
      );
    });

    test('should expose only the large title before scrolling', async ({ page }) => {
      await expect(page.locator('ion-app')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - main:
          - banner: Inbox
          - text: Messages
      `);
    });

    test('should expose only the small title after scrolling', async ({ page }) => {
      await page.locator('ion-content').evaluate((el: HTMLIonContentElement) => el.scrollToBottom());
      await page.locator('#large-title-header.header-collapse-condense-inactive').waitFor();

      await expect(page.locator('ion-app')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - banner: Inbox
        - main: Messages
      `);
    });
  });
});
