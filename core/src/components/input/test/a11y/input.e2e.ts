import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'], palettes: ['light', 'dark'] }).forEach(({ title, config }) => {
  test.describe(title('input: a11y'), () => {
    test('default layout should not have accessibility violations', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-input label="Label" placeholder="Placeholder"></ion-input>
          <ion-input placeholder="Placeholder">
            <div slot="label">Label"></div>
          </ion-input>
          <ion-input label="Label" value="My Text"></ion-input>
          <ion-input aria-label="Label"></ion-input>
          <ion-input label="Email" fill="solid" value="hi@ionic.io">
            <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="button">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-input>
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
          <ion-input class="has-focus" label="Label" value="My Text"></ion-input>
          <ion-input class="has-focus" label-placement="floating" label="Label" value="My Text"></ion-input>
          <ion-input class="has-focus" fill="outline" label-placement="floating" label="Label" value="My Text"></ion-input>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('input: label a11y for Android TalkBack'), () => {
    /**
     * Android TalkBack treats visible text elements as separate focusable items.
     * These tests verify that the label is hidden from a11y tree (aria-hidden)
     * while remaining associated with the input via aria-labelledby.
     */
    test('label text wrapper should be hidden from accessibility tree when using label prop', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Email" value="test@example.com"></ion-input>
        `,
        config
      );

      const labelTextWrapper = page.locator('ion-input .label-text-wrapper');
      await expect(labelTextWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    test('label text wrapper should be hidden from accessibility tree when using label slot', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">Email</div>
        </ion-input>
        `,
        config
      );

      const labelTextWrapper = page.locator('ion-input .label-text-wrapper');
      await expect(labelTextWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    test('native input should have aria-labelledby pointing to label text when using label prop', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Email" value="test@example.com"></ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      const labelText = page.locator('ion-input .label-text');

      const labelTextId = await labelText.getAttribute('id');
      expect(labelTextId).not.toBeNull();
      await expect(nativeInput).toHaveAttribute('aria-labelledby', labelTextId!);
    });

    test('native input should have aria-labelledby pointing to slotted label when using label slot', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">Email</div>
        </ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      const slottedLabel = page.locator('ion-input [slot="label"]');

      const slottedLabelId = await slottedLabel.getAttribute('id');
      expect(slottedLabelId).not.toBeNull();
      await expect(nativeInput).toHaveAttribute('aria-labelledby', slottedLabelId!);
    });

    test('should not add aria-labelledby when aria-label is provided on host', async ({ page }) => {
      await page.setContent(
        `
        <ion-input aria-label="Custom Label" value="test@example.com"></ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');

      await expect(nativeInput).toHaveAttribute('aria-label', 'Custom Label');
      await expect(nativeInput).not.toHaveAttribute('aria-labelledby');
    });

    test('should not add aria-hidden to label wrapper when no label is present', async ({ page }) => {
      await page.setContent(
        `
        <ion-input aria-label="Hidden Label" value="test@example.com"></ion-input>
        `,
        config
      );

      const labelTextWrapper = page.locator('ion-input .label-text-wrapper');

      await expect(labelTextWrapper).not.toHaveAttribute('aria-hidden', 'true');
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, config, screenshot }) => {
  test.describe(title('input: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
          <style>
            html {
              font-size: 310%;
            }
          </style>
          <ion-input label="Email" helper-text="Enter your email"></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot('input-scale'));
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: accessibility tree'), () => {
    test('should expose the name and value', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-input label="Label prop" value="Value"></ion-input>
          <ion-input value="Value"><div slot="label">Label slot</div></ion-input>
          <ion-input aria-label="Aria label" placeholder="Placeholder"></ion-input>
          <ion-input label="Clear input" clear-input="true" value="Value"></ion-input>
          <ion-input label="Counter" counter="true" maxlength="20" value="Value"></ion-input>
          <ion-input label="Password" type="password" value="secret">
            <ion-input-password-toggle slot="end"></ion-input-password-toggle>
          </ion-input>
          <ion-input label="Disabled" disabled="true" value="Value"></ion-input>
        </main>
      `,
        config
      );

      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - textbox "Label prop":
            - text: Value
          - textbox "Label slot":
            - text: Value
          - textbox "Aria label":
            - /placeholder: Placeholder
          - textbox "Clear input":
            - text: Value
          - button "reset"
          - textbox "Counter":
            - text: Value
          - text: 5 / 20
          - textbox "Password":
            - text: secret
          - button "Show password"
          - textbox "Disabled" [disabled]:
            - text: Value
      `);
    });
  });

  test.describe(title('input: accessible description'), () => {
    test('should describe the input with the helper text', async ({ page }) => {
      await page.setContent(
        `<ion-input label="Email" helper-text="Helper text" error-text="Error text"></ion-input>`,
        config
      );

      await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Helper text');
    });

    test('should describe the input with the error text when invalid', async ({ page }) => {
      await page.setContent(
        `<ion-input label="Email" class="ion-invalid ion-touched" helper-text="Helper text" error-text="Error text"></ion-input>`,
        config
      );

      await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Error text');
    });
  });
});

configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('input: aria attribute sync'), () => {
    test.beforeEach(() => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/27477',
      });
    });

    for (const attr of ['aria-invalid', 'aria-label', 'aria-required']) {
      test(`should update ${attr} on the native input after load`, async ({ page }) => {
        await page.setContent(`<ion-input label="Email" ${attr}="false"></ion-input>`, config);

        const host = page.locator('ion-input');
        const native = host.locator('input');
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
          <ion-input class="ion-touched ion-invalid" label="Email" error-text="Error"></ion-input>
        `,
        config
      );

      const host = page.locator('ion-input');
      const native = host.locator('input');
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

    test('should be labelled by its label again when a later aria-label is removed', async ({ page }) => {
      await page.setContent(`<ion-input label="Email"></ion-input>`, config);

      const host = page.locator('ion-input');
      const native = host.locator('input');
      const labelId = (await native.getAttribute('aria-labelledby'))!;

      await host.evaluate((el) => el.setAttribute('aria-label', 'Work email'));
      await expect(native).toHaveAttribute('aria-label', 'Work email');
      await expect(native).not.toHaveAttribute('aria-labelledby');

      await host.evaluate((el) => el.removeAttribute('aria-label'));
      await expect(native).not.toHaveAttribute('aria-label');
      await expect(native).toHaveAttribute('aria-labelledby', labelId);
    });

    test('should keep updating after the input is moved', async ({ page }) => {
      await page.setContent(
        `<ion-input label="Email" aria-invalid="false"></ion-input><div id="target"></div>`,
        config
      );

      const host = page.locator('ion-input');
      const native = host.locator('input');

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
