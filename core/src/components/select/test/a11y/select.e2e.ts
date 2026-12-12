import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'], palettes: ['light', 'dark'] }).forEach(({ title, config }) => {
  test.describe(title('select: a11y'), () => {
    test('default layout should not have accessibility violations', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-select label="Label" placeholder="Placeholder"></ion-select>
          <ion-select placeholder="Placeholder">
            <div slot="label">Label</div>
          </ion-select>
          <ion-select label="Label" value="a">
            <ion-select-option value="a">Apple</ion-select-option>
          </ion-select>
          <ion-select aria-label="Label"></ion-select>
          <ion-item>
            <ion-select label="My Label" value="apples">
              <ion-select-option value="apples">Apples</ion-select-option>
              <ion-select-option value="bananas">Bananas</ion-select-option>
              <ion-select-option value="oranges">Oranges</ion-select-option>
            </ion-select>
          </ion-item>
          <ion-select id="multiple" multiple="true" label="My Label">
            <ion-select-option value="apples">Apples</ion-select-option>
            <ion-select-option value="bananas">Bananas</ion-select-option>
            <ion-select-option value="oranges">Oranges</ion-select-option>
          </ion-select>
          <ion-select label="My Label" label-placement="floating">
            <ion-icon slot="start" name="pizza" aria-hidden="true"></ion-icon>
            <ion-select-option value="apples">Apples</ion-select-option>
            <ion-select-option value="bananas">Bananas</ion-select-option>
            <ion-select-option value="oranges">Oranges</ion-select-option>
            <ion-button slot="end" aria-label="button">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-select>

          <script>
            const multiple = document.querySelector('#multiple');
            multiple.value = ['apples', 'bananas'];
          </script>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('focused state should not have accessibility violations', async ({ page }) => {
      /**
       * The primary color against the focus background
       * when using fill="solid" does not meet AA
       * contrast guidelines so it excluded from the test.
       * The contrast here is a significant improvement
       * over what Ionic has had in the past, so the team
       * has decided that this tradeoff is acceptable since
       * the scope of the problem is limited to the focus
       * state with the primary color when fill="solid".
       */
      await page.setContent(
        `
        <main>
          <ion-select class="has-focus" label="Label" value="a">
            <ion-select-option value="a">Apple</ion-select-option>
          </ion-select>
          <ion-select class="has-focus" label-placement="floating" label="Label" value="a">
            <ion-select-option value="a">Apple</ion-select-option>
          </ion-select>
          <ion-select class="has-focus" fill="outline" label-placement="floating" label="Label" value="a">
            <ion-select-option value="a">Apple</ion-select-option>
          </ion-select>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, config, screenshot }) => {
  test.describe(title('select: a11y'), () => {
    test.describe(title('select: font scaling'), () => {
      test('should scale text on larger font sizes', async ({ page }) => {
        await page.setContent(
          `
            <style>
              html {
                font-size: 310%;
              }
            </style>
            <ion-select label="Fruit" value="apple" placeholder="Placeholder">
              <ion-select-option value="apple">Apple</ion-select-option>
              <ion-select-option value="banana">Banana</ion-select-option>
              <ion-select-option value="orange">Orange</ion-select-option>
            </ion-select>
          `,
          config
        );

        const select = page.locator('ion-select');
        await expect(select).toHaveScreenshot(screenshot('select-scale'));
      });
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('select: accessibility tree'), () => {
    test('should expose the name and value', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-select label="Label prop" value="apple">
            <ion-select-option value="apple">Apple</ion-select-option>
            <ion-select-option value="banana">Banana</ion-select-option>
          </ion-select>
          <ion-select placeholder="Placeholder">
            <div slot="label">Label slot</div>
            <ion-select-option value="apple">Apple</ion-select-option>
          </ion-select>
          <ion-select aria-label="Aria label" value="banana">
            <ion-select-option value="apple">Apple</ion-select-option>
            <ion-select-option value="banana">Banana</ion-select-option>
          </ion-select>
          <ion-select label="Disabled" disabled="true">
            <ion-select-option value="apple">Apple</ion-select-option>
          </ion-select>
        </main>
      `,
        config
      );

      // The selected text and the toggle icon should not be announced on their own
      // TODO(FW-7029): the label should not also be exposed as text
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - text: Label prop
          - button "Label prop, Apple"
          - text: Label slot
          - button "Label slot, Placeholder"
          - button "Aria label, Banana"
          - text: Disabled
          - button "Disabled" [disabled]
      `);
    });
  });

  test.describe(title('select: accessible description'), () => {
    test('should describe the select with the helper text', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" helper-text="Helper text" error-text="Error text"><ion-select-option value="apple">Apple</ion-select-option></ion-select>`,
        config
      );

      await expect(page.getByRole('button', { name: 'Fruit' })).toHaveAccessibleDescription('Helper text');
    });

    test('should describe the select with the error text when invalid', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" class="ion-invalid ion-touched" helper-text="Helper text" error-text="Error text"><ion-select-option value="apple">Apple</ion-select-option></ion-select>`,
        config
      );

      await expect(page.getByRole('button', { name: 'Fruit' })).toHaveAccessibleDescription('Error text');
    });
  });

  // TODO(FW-8177): the action sheet, popover and modal dialogs should be named after the select's label
  test.describe(title('select: interfaces accessibility tree'), () => {
    const options = `
      <ion-select-option value="apple">Apple</ion-select-option>
      <ion-select-option value="banana">Banana</ion-select-option>
    `;

    test('should expose the alert interface', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" interface="alert" value="apple">${options}</ion-select>`,
        config
      );

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('ion-select').click();
      await ionAlertDidPresent.next();

      await expect(page.locator('ion-alert')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - alertdialog "Fruit":
          - heading "Fruit" [level=2]
          - radiogroup:
            - radio "Apple" [checked]
            - radio "Banana" [checked=false]
          - button "Cancel"
          - button "OK"
      `);
    });

    test('should expose the action sheet interface', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" interface="action-sheet" value="apple">${options}</ion-select>`,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      await page.locator('ion-select').click();
      await ionActionSheetDidPresent.next();

      await expect(page.locator('ion-action-sheet')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog:
          - radiogroup:
            - radio "Apple" [checked]
            - radio "Banana" [checked=false]
          - button "Cancel"
      `);
    });

    test('should expose the popover interface', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" interface="popover" value="apple">${options}</ion-select>`,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      await page.locator('ion-select').click();
      await ionPopoverDidPresent.next();

      await expect(page.locator('ion-popover')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog:
          - list:
            - radiogroup:
              - radio "Apple" [checked]
              - radio "Banana" [checked=false]
      `);
    });

    test('should expose the modal interface', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" interface="modal" value="apple">${options}</ion-select>`,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('ion-select').click();
      await ionModalDidPresent.next();

      await expect(page.locator('ion-modal')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog:
          - banner:
            - button "Cancel"
          - list:
            - radiogroup:
              - radio "Apple" [checked]
              - radio "Banana" [checked=false]
      `);
    });

    test('should expose the checkboxes when multiple', async ({ page }) => {
      await page.setContent(
        `<ion-select label="Fruit" interface="popover" multiple="true">${options}</ion-select>`,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      await page.locator('ion-select').click();
      await ionPopoverDidPresent.next();

      await expect(page.locator('ion-popover')).toMatchAriaSnapshot(`
        - /children: deep-equal
        - dialog:
          - list:
            - listitem:
              - checkbox "Apple" [checked=false]
            - listitem:
              - checkbox "Banana" [checked=false]
      `);
    });
  });
});
