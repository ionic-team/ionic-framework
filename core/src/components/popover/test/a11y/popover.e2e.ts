import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('popover: accessibility tree'), () => {
    test('should expose the dialog with its content', async ({ page }) => {
      await page.setContent(
        `
        <ion-popover aria-label="Options">
          <ion-content>
            <ion-list>
              <ion-item button="true">Copy</ion-item>
              <ion-item button="true">Paste</ion-item>
            </ion-list>
          </ion-content>
        </ion-popover>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const popover = page.locator('ion-popover');

      await popover.evaluate((el: HTMLIonPopoverElement) => el.present());
      await ionPopoverDidPresent.next();

      await expect(popover).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog "Options":
          - list:
            - listitem:
              - button "Copy"
            - listitem:
              - button "Paste"
      `);
    });

    test('should expose an unnamed dialog without an aria-label', async ({ page }) => {
      await page.setContent(
        `
        <ion-popover>
          <ion-content>
            <p>Popover content</p>
          </ion-content>
        </ion-popover>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const popover = page.locator('ion-popover');

      await popover.evaluate((el: HTMLIonPopoverElement) => el.present());
      await ionPopoverDidPresent.next();

      await expect(popover).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog:
          - paragraph: Popover content
      `);
    });
  });
});
