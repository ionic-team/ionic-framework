import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('modal: a11y'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.goto(`/src/components/modal/test/a11y`, config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const button = page.locator('#open-modal');
      const modal = page.locator('#a11y-modal .modal-wrapper');

      await expect(modal).toHaveAttribute('role', 'dialog');

      await button.click();
      await ionModalDidPresent.next();

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('should name the dialog with aria-labelledby', async ({ page }) => {
      await page.goto(`/src/components/modal/test/a11y`, config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('#open-labelledby-modal').click();
      await ionModalDidPresent.next();

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    // The focused wrapper must not show a focus ring when opened via keyboard.
    test('should not render a focus ring on the wrapper when presented via keyboard', async ({ page }) => {
      await page.goto(`/src/components/modal/test/a11y`, config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const button = page.locator('#open-modal');
      const wrapper = page.locator('#a11y-modal .modal-wrapper');

      // Open with the keyboard so :focus-visible applies to the wrapper.
      await button.focus();
      await page.keyboard.press('Enter');
      await ionModalDidPresent.next();

      await expect(wrapper).toBeFocused();
      await expect(wrapper).toHaveCSS('outline-style', 'none');
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('modal: accessibility tree'), () => {
    test('should expose the dialog with its name and content', async ({ page }) => {
      await page.setContent(
        `
        <ion-modal aria-label="Edit profile">
          <ion-header>
            <ion-toolbar>
              <ion-title>Edit profile</ion-title>
            </ion-toolbar>
          </ion-header>
          <ion-content>
            <p>Profile details</p>
          </ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await expect(modal).toMatchAriaSnapshot(`
        - dialog "Edit profile":
          - /children: deep-equal
          - banner: Edit profile
          - paragraph: Profile details
      `);
    });

    test('should expose the sheet handle as a button', async ({ page }) => {
      await page.setContent(
        `
        <ion-modal aria-label="Filters" initial-breakpoint="0.5">
          <ion-content>
            <p>Filter options</p>
          </ion-content>
        </ion-modal>

        <script>
          const modal = document.querySelector('ion-modal');
          modal.breakpoints = [0, 0.5, 1];
        </script>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await expect(modal).toMatchAriaSnapshot(`
        - dialog "Filters":
          - /children: deep-equal
          - button "Activate to adjust the size of the dialog overlaying the screen"
          - paragraph: Filter options
      `);
    });
  });
});
