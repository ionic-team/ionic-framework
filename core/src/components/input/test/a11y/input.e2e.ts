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
     * while the input is still named by it. The label prop is referenced with
     * aria-labelledby. A slotted label is outside the shadow root, so its text
     * is used as the aria-label instead.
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

    test('native input should be named by the label text when using label prop', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Email" value="test@example.com"></ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');

      await expect(nativeInput).toHaveAccessibleName('Email');
    });

    test('native input should have aria-label set to the slotted label text when using label slot', async ({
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

      await expect(nativeInput).toHaveAttribute('aria-label', 'Email');
      await expect(nativeInput).not.toHaveAttribute('aria-labelledby');
      await expect(nativeInput).toHaveAccessibleName('Email');
    });

    test('native input should update its aria-label when the slotted label is replaced', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">Email</div>
        </ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      await expect(nativeInput).toHaveAttribute('aria-label', 'Email');

      await page.evaluate(() => {
        const input = document.querySelector('ion-input')!;
        const newLabel = document.createElement('div');
        newLabel.slot = 'label';
        newLabel.textContent = 'Username';
        input.querySelector('[slot="label"]')!.replaceWith(newLabel);
      });

      await expect(nativeInput).toHaveAttribute('aria-label', 'Username');
    });

    test('native input should update its aria-label when the slotted label text changes in place', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">Email</div>
        </ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      await expect(nativeInput).toHaveAttribute('aria-label', 'Email');

      await page.evaluate(() => {
        document.querySelector('ion-input [slot="label"]')!.firstChild!.nodeValue = 'Username';
      });

      await expect(nativeInput).toHaveAttribute('aria-label', 'Username');
    });

    test('native input should not be named by hidden text in the slotted label', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">
            Email
            <span style="display: none">(Required)</span>
            <span hidden>(Hidden)</span>
            <span aria-hidden="true">*</span>
          </div>
        </ion-input>
        `,
        config
      );

      const nativeInput = page.locator('ion-input input');
      await expect(nativeInput).toHaveAccessibleName('Email');
    });

    test('native input should be named by an aria-label on the slotted label', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <span slot="label" aria-label="Email address">Email</span>
        </ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleName('Email address');
    });

    test('native input should be named by an aria-label inside the slotted label', async ({ page }) => {
      await page.setContent(
        `
        <ion-input value="test@example.com">
          <div slot="label">Email <span aria-label="(required)">*</span></div>
        </ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleName('Email (required)');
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

/**
 * This behavior does not vary across modes/directions
 */
configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('input: aria references'), () => {
    test('native input should be named by the element referenced with aria-labelledby on the host', async ({
      page,
    }) => {
      await page.setContent(
        `
        <span id="custom-label">Work email</span>
        <ion-input label="Email" aria-labelledby="custom-label"></ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleName('Work email');
    });

    test('native input should be named by a hidden element referenced with aria-labelledby on the host', async ({
      page,
    }) => {
      await page.setContent(
        `
        <span id="custom-label" hidden>Work email</span>
        <ion-input label="Email" aria-labelledby="custom-label"></ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleName('Work email');
    });

    test('native input should be named by the aria-label of the element referenced on the host', async ({ page }) => {
      await page.setContent(
        `
        <span id="custom-label" aria-label="Work email address">Work email</span>
        <ion-input label="Email" aria-labelledby="custom-label"></ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleName('Work email address');
    });

    test('native input should be described by the element referenced with aria-describedby on the host', async ({
      page,
    }) => {
      await page.setContent(
        `
        <span id="custom-description">We never share your email</span>
        <ion-input label="Email" aria-describedby="custom-description"></ion-input>
        `,
        config
      );

      await expect(page.locator('ion-input input')).toHaveAccessibleDescription('We never share your email');
    });

    test('native input should update its name when the referenced element text changes', async ({ page }) => {
      await page.setContent(
        `
        <span id="custom-label">Work email</span>
        <ion-input label="Email" aria-labelledby="custom-label"></ion-input>
        `,
        config
      );

      const native = page.locator('ion-input input');
      await expect(native).toHaveAccessibleName('Work email');

      await page.locator('#custom-label').evaluate((el: HTMLElement) => {
        el.firstChild!.nodeValue = 'Personal email';
      });

      await expect(native).toHaveAccessibleName('Personal email');
    });

    test('native input should keep its label and helper text when the referenced elements do not exist', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-input label="Email" helper-text="Enter your email" aria-labelledby="missing-label" aria-describedby="missing-description"></ion-input>
        `,
        config
      );

      const native = page.locator('ion-input input');
      await expect(native).toHaveAccessibleName('Email');
      await expect(native).toHaveAccessibleDescription('Enter your email');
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
