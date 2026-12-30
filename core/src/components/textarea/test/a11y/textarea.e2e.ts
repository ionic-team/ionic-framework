import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'], palettes: ['light', 'dark'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: a11y'), () => {
    test('default layout should not have accessibility violations', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-textarea label="Label" placeholder="Placeholder"></ion-textarea>
          <ion-textarea placeholder="Placeholder">
            <div slot="label">Label"></div>
          </ion-textarea>
          <ion-textarea label="Label" value="My Text"></ion-textarea>
          <ion-textarea aria-label="Label"></ion-textarea>
          <ion-textarea label="Email" label-placement="floating" fill="solid" value="hi@ionic.io">
            <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="button">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-textarea>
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
          <ion-textarea class="has-focus" label="Label" value="My Text"></ion-textarea>
          <ion-textarea class="has-focus" label-placement="floating" label="Label" value="My Text"></ion-textarea>
          <ion-textarea class="has-focus" fill="outline" label-placement="floating" label="Label" value="My Text"></ion-textarea>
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
  test.describe(title('textarea: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 310%;
          }
        </style>
        <ion-textarea label="Email" helper-text="Enter your email"></ion-textarea>
      `,
        config
      );

      const textarea = page.locator('ion-textarea');

      await expect(textarea).toHaveScreenshot(screenshot('textarea-scale'));
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: accessibility tree'), () => {
    test('should expose the name and value', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-textarea label="Label prop" value="Value"></ion-textarea>
          <ion-textarea value="Value"><div slot="label">Label slot</div></ion-textarea>
          <ion-textarea aria-label="Aria label" placeholder="Placeholder"></ion-textarea>
          <ion-textarea label="Counter" counter="true" maxlength="20" value="Value"></ion-textarea>
          <ion-textarea label="Disabled" disabled="true" value="Value"></ion-textarea>
        </main>
      `,
        config
      );

      // TODO(FW-7029): the label should not also be exposed as text, which also merges the counter into the next label
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - text: Label prop
          - textbox "Label prop":
            - text: Value
          - text: Label slot
          - textbox "Label slot":
            - text: Value
          - textbox "Aria label":
            - /placeholder: Placeholder
          - text: Counter
          - textbox "Counter":
            - text: Value
          - text: 5 / 20 Disabled
          - textbox "Disabled" [disabled]:
            - text: Value
      `);
    });
  });

  test.describe(title('textarea: accessible description'), () => {
    test('should describe the textarea with the helper text', async ({ page }) => {
      await page.setContent(
        `<ion-textarea label="Comments" helper-text="Helper text" error-text="Error text"></ion-textarea>`,
        config
      );

      await expect(page.getByRole('textbox', { name: 'Comments' })).toHaveAccessibleDescription('Helper text');
    });

    test('should describe the textarea with the error text when invalid', async ({ page }) => {
      await page.setContent(
        `<ion-textarea label="Comments" class="ion-invalid ion-touched" helper-text="Helper text" error-text="Error text"></ion-textarea>`,
        config
      );

      await expect(page.getByRole('textbox', { name: 'Comments' })).toHaveAccessibleDescription('Error text');
    });
  });
});

configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: aria attribute sync'), () => {
    test.beforeEach(() => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/27477',
      });
    });

    for (const attr of ['aria-invalid', 'aria-label', 'aria-required']) {
      test(`should update ${attr} on the native textarea after load`, async ({ page }) => {
        await page.setContent(`<ion-textarea label="Email" ${attr}="false"></ion-textarea>`, config);

        const host = page.locator('ion-textarea');
        const native = host.locator('textarea');
        await expect(native).toHaveAttribute(attr, 'false');

        await host.evaluate((el, attr) => el.setAttribute(attr, 'true'), attr);
        await expect(native).toHaveAttribute(attr, 'true');
      });
    }

    test('should use its own aria-describedby and aria-invalid again when the host attributes are removed', async ({
      page,
    }) => {
      await page.setContent(
        `
          <p id="description">Description</p>
          <ion-textarea class="ion-touched ion-invalid" label="Email" error-text="Error"></ion-textarea>
        `,
        config
      );

      const host = page.locator('ion-textarea');
      const native = host.locator('textarea');
      const errorTextId = (await host.locator('.error-text').getAttribute('id'))!;
      await expect(native).toHaveAttribute('aria-describedby', errorTextId);
      await expect(native).toHaveAttribute('aria-invalid', 'true');

      await host.evaluate((el) => {
        el.setAttribute('aria-describedby', 'description');
        el.setAttribute('aria-invalid', 'false');
      });
      await expect(native).toHaveAttribute('aria-describedby', 'description');
      await expect(native).toHaveAttribute('aria-invalid', 'false');

      await host.evaluate((el) => {
        el.removeAttribute('aria-describedby');
        el.removeAttribute('aria-invalid');
      });
      await expect(native).toHaveAttribute('aria-describedby', errorTextId);
      await expect(native).toHaveAttribute('aria-invalid', 'true');
    });

    test('should keep updating after the textarea is moved', async ({ page }) => {
      await page.setContent(
        `<ion-textarea label="Email" aria-invalid="false"></ion-textarea><div id="target"></div>`,
        config
      );

      const host = page.locator('ion-textarea');
      const native = host.locator('textarea');

      await host.evaluate((el) => {
        el.remove();
        el.setAttribute('aria-invalid', 'true');
        document.querySelector('#target')!.appendChild(el);
      });
      await expect(native).toHaveAttribute('aria-invalid', 'true');

      await host.evaluate((el) => el.setAttribute('aria-invalid', 'false'));
      await expect(native).toHaveAttribute('aria-invalid', 'false');
    });
  });
});
