import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ config, title }) => {
  test.describe(title('accordion: a11y'), () => {
    // TODO(ROU-8157): remove skip once the keyboard navigation is working again
    test.skip('accordions should be keyboard navigable', async ({ page, skip, browserName }) => {
      // TODO(ROU-5358): remove skip once issue is resolved
      skip.browser('firefox', 'https://github.com/ionic-team/ionic-framework/issues/25070');
      // TODO (ROU-5437)
      skip.browser('webkit', 'Safari 16 only allows text fields and pop-up menus to be focused.');

      await page.goto(`/src/components/accordion/test/a11y`, config);
      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

      const personalInfoHeader = page.locator('ion-accordion:first-child > ion-item');
      const billingAddressHeader = page.locator('ion-accordion:nth-child(2) > ion-item');
      const shippingAddressHeader = page.locator('ion-accordion:nth-child(3) > ion-item');
      const addressInput = page.locator('#address1 input');

      await page.keyboard.press(tabKey);
      await expect(personalInfoHeader).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(billingAddressHeader).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(shippingAddressHeader).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(personalInfoHeader).toBeFocused();

      await page.keyboard.press('ArrowUp');
      await expect(shippingAddressHeader).toBeFocused();

      // open Shipping Address accordion and move focus to the input inside it
      await page.keyboard.press('Enter');
      await page.waitForChanges();
      await page.keyboard.press(tabKey);
      await expect(addressInput).toBeFocused();

      // ensure keyboard interaction doesn't move focus from body
      await page.keyboard.press('ArrowDown');
      await expect(addressInput).toBeFocused();
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('accordion: accessibility tree'), () => {
    test('should expose the headers and only the expanded content', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-accordion-group value="personal">
            <ion-accordion value="personal">
              <ion-item slot="header">
                <ion-label>Personal information</ion-label>
              </ion-item>
              <div slot="content">Name and email</div>
            </ion-accordion>
            <ion-accordion value="billing">
              <ion-item slot="header">
                <ion-label>Billing address</ion-label>
              </ion-item>
              <div slot="content">Street and city</div>
            </ion-accordion>
            <ion-accordion value="shipping" disabled="true">
              <ion-item slot="header">
                <ion-label>Shipping address</ion-label>
              </ion-item>
              <div slot="content">Street and city</div>
            </ion-accordion>
          </ion-accordion-group>
        </main>
      `,
        config
      );

      /**
       * The content of collapsed accordions should not be announced.
       * [expanded=false] is written by hand, since regenerating the
       * snapshot drops false states.
       */
      // TODO(FW-8174): add [disabled] once the header exposes it
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - button "Personal information" [expanded]
          - region "Personal information": Name and email
          - button "Billing address" [expanded=false]
          - button "Shipping address" [expanded=false]
      `);
    });
  });
});
