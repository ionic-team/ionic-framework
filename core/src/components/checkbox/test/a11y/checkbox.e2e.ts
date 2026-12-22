import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'], modes: ['md', 'ios', 'ionic-md'], palettes: ['light', 'dark'] }).forEach(
  ({ title, config }) => {
    test.describe(title('checkbox: a11y'), () => {
      test('should not have accessibility violations', async ({ page }) => {
        await page.setContent(
          `
        <main>
          <ion-checkbox>Label</ion-checkbox>
          <ion-checkbox aria-label="my aria label"></ion-checkbox>
          <ion-checkbox checked="true">Checked</ion-checkbox>
          <ion-item>
            <ion-checkbox>Checkbox in item</ion-checkbox>
          </ion-item>
        </main>
      `,
          config
        );

        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    });
  }
);

configs({ directions: ['ltr'], modes: ['md', 'ios', 'ionic-md'] }).forEach(({ title, config, screenshot }) => {
  test.describe(title('checkbox: a11y'), () => {
    test.describe(title('checkbox: font scaling'), () => {
      test('should scale text on larger font sizes', async ({ page }) => {
        await page.setContent(
          `
            <style>
              html {
                font-size: 310%;
              }
            </style>
            <ion-checkbox checked>Checked</ion-checkbox>
          `,
          config
        );

        const checkbox = page.locator('ion-checkbox');
        await expect(checkbox).toHaveScreenshot(screenshot('checkbox-scale'));
      });
    });
  });
});

/**
 * These assert `ion-focusable`, not the rendered ring, because `ion-focused`
 * relies on keyboard-mode detection that is flaky on WebKit. Gating is mode-independent.
 */
configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('checkbox: focus indicator'), () => {
    test('standalone checkbox should be focusable', async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <ion-checkbox aria-label="Checkbox">Checkbox</ion-checkbox>
        </ion-app>
      `,
        config
      );

      const checkbox = page.locator('ion-checkbox');
      await expect(checkbox).toHaveClass(/ion-focusable/);
    });

    test('checkbox in a single-input item should not show its own focus indicator', async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <ion-item>
            <ion-checkbox>Checkbox</ion-checkbox>
          </ion-item>
        </ion-app>
      `,
        config
      );

      const checkbox = page.locator('ion-checkbox');
      const item = page.locator('ion-item');
      await expect(checkbox).not.toHaveClass(/ion-focusable/);
      await expect(item).toHaveClass(/ion-focusable/);
    });

    test('checkbox in a multi-input item should be focusable', async ({ page }) => {
      await page.setContent(
        `
        <ion-app>
          <ion-item>
            <ion-checkbox>Checkbox 1</ion-checkbox>
            <ion-checkbox>Checkbox 2</ion-checkbox>
          </ion-item>
        </ion-app>
      `,
        config
      );

      const checkboxes = page.locator('ion-checkbox');
      await expect(checkboxes.nth(0)).toHaveClass(/ion-focusable/);
      await expect(checkboxes.nth(1)).toHaveClass(/ion-focusable/);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('checkbox: accessibility tree'), () => {
    test('should expose the name and checked state', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-checkbox>Unchecked</ion-checkbox>
          <ion-checkbox checked="true">Checked</ion-checkbox>
          <ion-checkbox indeterminate="true">Indeterminate</ion-checkbox>
          <ion-checkbox disabled="true">Disabled</ion-checkbox>
          <ion-checkbox aria-label="Aria label"></ion-checkbox>
          <ion-checkbox helper-text="Helper text">With helper text</ion-checkbox>
        </main>
      `,
        config
      );

      // The checkmark icon should not be announced
      // TODO(FW-8172): the name should not include the helper text
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - checkbox "Unchecked" [checked=false]
          - checkbox "Checked" [checked]
          - checkbox "Indeterminate" [checked=mixed]
          - checkbox "Disabled" [checked=false] [disabled]
          - checkbox "Aria label" [checked=false]
          - checkbox "With helper text Helper text" [checked=false]
      `);
    });
  });

  // TODO(FW-8172): switch to test() once the description resolves. The host's
  // aria-describedby points at the hint text inside the shadow root, so it's empty.
  test.describe(title('checkbox: accessible description'), () => {
    test.fail('should describe the checkbox with the helper text', async ({ page }) => {
      await page.setContent(
        `<ion-checkbox helper-text="Helper text" error-text="Error text">Agree</ion-checkbox>`,
        config
      );

      await expect(page.getByRole('checkbox')).toHaveAccessibleDescription('Helper text');
    });

    test.fail('should describe the checkbox with the error text when invalid', async ({ page }) => {
      await page.setContent(
        `<ion-checkbox class="ion-invalid ion-touched" helper-text="Helper text" error-text="Error text">Agree</ion-checkbox>`,
        config
      );

      await expect(page.getByRole('checkbox')).toHaveAccessibleDescription('Error text');
    });
  });
});
