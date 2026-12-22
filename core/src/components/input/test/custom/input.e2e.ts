import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: custom'), () => {
    test('should allow styling the container part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(container) {
            background-color: blue;
          }
        </style>

        <ion-input label="input"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const container = await input.evaluate((el: HTMLIonInputElement) => {
        const containerEl = el.shadowRoot?.querySelector('[part="container"]') as HTMLElement | null;
        if (!containerEl) {
          return '';
        }
        return getComputedStyle(containerEl).backgroundColor;
      });

      expect(container).toBe('rgb(0, 0, 255)');
    });

    test('should allow styling the label part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(label) {
            color: green;
          }
        </style>

        <ion-input label="Test Label"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const labelColor = await input.evaluate((el: HTMLIonInputElement) => {
        const labelEl = el.shadowRoot?.querySelector('[part="label"]') as HTMLElement | null;
        if (!labelEl) {
          return '';
        }
        return getComputedStyle(labelEl).color;
      });

      expect(labelColor).toBe('rgb(0, 128, 0)');
    });

    test('should allow styling the native input', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(native) {
            color: red;
          }
        </style>

        <ion-input label="input"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const color = await input.evaluate(
        (el: HTMLIonInputElement) => getComputedStyle(el.shadowRoot?.querySelector('input') as HTMLInputElement).color
      );

      expect(color).toBe('rgb(255, 0, 0)');
    });

    test('should allow styling the supporting-text part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(supporting-text) {
            color: blue;
          }
        </style>

        <ion-input label="input" helper-text="Helper text"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      await input.waitFor();

      const supportingTextColor = await input.evaluate((el: HTMLIonInputElement) => {
        // Query for the visible helper-text element which has the supporting-text part
        // Use attribute selector that matches space-separated part values
        const helperTextEl = el.shadowRoot?.querySelector('[part~="helper-text"]') as HTMLElement | null;
        if (!helperTextEl) {
          return '';
        }
        return getComputedStyle(helperTextEl).color;
      });

      expect(supportingTextColor).toBe('rgb(0, 0, 255)');
    });

    test('should allow styling the helper-text part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(helper-text) {
            color: red;
          }
        </style>

        <ion-input label="input" helper-text="Helper text"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      await input.waitFor();

      const helperTextColor = await input.evaluate((el: HTMLIonInputElement) => {
        const helperTextEl = el.shadowRoot?.querySelector('[part~="helper-text"]') as HTMLElement | null;
        if (!helperTextEl) {
          return '';
        }
        return getComputedStyle(helperTextEl).color;
      });

      expect(helperTextColor).toBe('rgb(255, 0, 0)');
    });

    test('should allow styling the error-text part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(error-text) {
            color: red;
          }
        </style>

        <ion-input label="input" class="ion-invalid ion-touched" error-text="Error text"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      await input.waitFor();

      const errorTextColor = await input.evaluate((el: HTMLIonInputElement) => {
        const errorTextEl = el.shadowRoot?.querySelector('[part~="error-text"]') as HTMLElement | null;
        if (!errorTextEl) {
          return '';
        }
        return getComputedStyle(errorTextEl).color;
      });

      expect(errorTextColor).toBe('rgb(255, 0, 0)');
    });

    test('should allow styling the counter part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(counter) {
            color: green;
          }
        </style>

        <ion-input label="input" counter="true" maxlength="100"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const counterColor = await input.evaluate((el: HTMLIonInputElement) => {
        const counterEl = el.shadowRoot?.querySelector('[part="counter"]') as HTMLElement | null;
        if (!counterEl) {
          return '';
        }
        return getComputedStyle(counterEl).color;
      });

      expect(counterColor).toBe('rgb(0, 128, 0)');
    });

    test('should allow styling the bottom part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(bottom) {
            background-color: blue;
          }
        </style>

        <ion-input label="input" helper-text="Helper text"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const bottomBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const bottomEl = el.shadowRoot?.querySelector('[part="bottom"]') as HTMLElement | null;
        if (!bottomEl) {
          return '';
        }
        return getComputedStyle(bottomEl).backgroundColor;
      });

      expect(bottomBgColor).toBe('rgb(0, 0, 255)');
    });

    test('should allow styling the start and end parts', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(start) {
            background-color: red;
          }

          ion-input::part(end) {
            background-color: blue;
          }
        </style>

        <ion-input label="input">
          <span slot="start">Start</span>
          <span slot="end">End</span>
        </ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const startBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const startEl = el.shadowRoot?.querySelector('[part="start"]') as HTMLElement | null;
        if (!startEl) {
          return '';
        }
        return getComputedStyle(startEl).backgroundColor;
      });

      const endBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const endEl = el.shadowRoot?.querySelector('[part="end"]') as HTMLElement | null;
        if (!endEl) {
          return '';
        }
        return getComputedStyle(endEl).backgroundColor;
      });

      expect(startBgColor).toBe('rgb(255, 0, 0)');
      expect(endBgColor).toBe('rgb(0, 0, 255)');
    });

    /**
     * The ionic theme flattens the control with `display: contents`, so it has
     * no box to paint. Only the native themes can honor a background here.
     */
    test('should allow styling the control part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(control) {
            background-color: green;
          }
        </style>

        <ion-input label="input" label-placement="stacked"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const controlBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const controlEl = el.shadowRoot?.querySelector('[part="control"]') as HTMLElement | null;
        if (!controlEl) {
          return '';
        }
        return getComputedStyle(controlEl).backgroundColor;
      });

      expect(controlBgColor).toBe('rgb(0, 128, 0)');
    });

    test('should allow styling the wrapper part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(wrapper) {
            background-color: red;
          }
        </style>

        <ion-input label="input"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const wrapperBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const wrapperEl = el.shadowRoot?.querySelector('[part="wrapper"]') as HTMLElement | null;
        if (!wrapperEl) {
          return '';
        }
        return getComputedStyle(wrapperEl).backgroundColor;
      });

      expect(wrapperBgColor).toBe('rgb(255, 0, 0)');
    });

    test('should allow styling the clear-button part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-input::part(clear-button) {
            background-color: blue;
          }
        </style>

        <ion-input label="input" value="value" clear-input="true"></ion-input>
      `,
        config
      );

      const input = await page.locator('ion-input');
      const clearButtonBgColor = await input.evaluate((el: HTMLIonInputElement) => {
        const clearButtonEl = el.shadowRoot?.querySelector('[part="clear-button"]') as HTMLElement | null;
        if (!clearButtonEl) {
          return '';
        }
        return getComputedStyle(clearButtonEl).backgroundColor;
      });

      expect(clearButtonBgColor).toBe('rgb(0, 0, 255)');
    });
  });
});
