import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('fab: accessibility tree'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-fab>
            <ion-fab-button aria-label="Share">
              <ion-icon name="share" aria-hidden="true"></ion-icon>
            </ion-fab-button>
            <ion-fab-list side="top">
              <ion-fab-button aria-label="Email">
                <ion-icon name="mail" aria-hidden="true"></ion-icon>
              </ion-fab-button>
              <ion-fab-button aria-label="Message">
                <ion-icon name="chatbubble" aria-hidden="true"></ion-icon>
              </ion-fab-button>
            </ion-fab-list>
          </ion-fab>
        </main>
      `,
        config
      );
    });

    test('should not expose the list when it is closed', async ({ page }) => {
      // TODO(FW-8175): add [expanded=false] once the fab button exposes it
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - button "Share"
      `);
    });

    test('should expose the list when it is open', async ({ page }) => {
      await page.locator('ion-fab > ion-fab-button').click();
      await expect(page.locator('ion-fab-list ion-fab-button').last()).toHaveClass(/fab-button-show/);

      // TODO(FW-8175): add [expanded] once the fab button exposes it
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - button "Share"
          - button "Email"
          - button "Message"
      `);
    });
  });
});
