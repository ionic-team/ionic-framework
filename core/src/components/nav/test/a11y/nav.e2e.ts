import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('nav: accessibility tree'), () => {
    test('should expose only the active page', async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <ion-nav></ion-nav>
        </ion-app>

        <script>
          class PageInbox extends HTMLElement {
            connectedCallback() {
              this.innerHTML = \`
                <ion-header>
                  <ion-toolbar>
                    <ion-title>Inbox</ion-title>
                  </ion-toolbar>
                </ion-header>
                <ion-content>
                  <p>Messages</p>
                </ion-content>
              \`;
            }
          }

          class PageMessage extends HTMLElement {
            connectedCallback() {
              this.innerHTML = \`
                <ion-header>
                  <ion-toolbar>
                    <ion-buttons slot="start">
                      <ion-back-button></ion-back-button>
                    </ion-buttons>
                    <ion-title>Message</ion-title>
                  </ion-toolbar>
                </ion-header>
                <ion-content>
                  <p>Message body</p>
                </ion-content>
              \`;
            }
          }

          customElements.define('page-inbox', PageInbox);
          customElements.define('page-message', PageMessage);
        </script>
      `,
        config
      );

      const nav = page.locator('ion-nav');

      await nav.evaluate((el: HTMLIonNavElement) => el.setRoot('page-inbox'));
      await nav.evaluate((el: HTMLIonNavElement) => el.push('page-message'));

      /**
       * The back button is named by its visible "Back" text in iOS
       * and by its "back" aria-label in MD.
       */
      await expect(page.locator('ion-app')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - banner:
          - button /^[Bb]ack$/
          - text: Message
        - main:
          - paragraph: Message body
      `);
    });
  });
});
