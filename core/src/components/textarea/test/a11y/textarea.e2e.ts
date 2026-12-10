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

/**
 * This behavior does not vary across modes/directions
 */
configs({ directions: ['ltr'], modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('textarea: aria references'), () => {
    test('native textarea should be named by the element referenced with aria-labelledby on the host', async ({
      page,
    }) => {
      await page.setContent(
        `
        <span id="custom-label">Work email</span>
        <ion-textarea label="Email" aria-labelledby="custom-label"></ion-textarea>
        `,
        config
      );

      await expect(page.locator('ion-textarea textarea')).toHaveAccessibleName('Work email');
    });

    test('native textarea should be described by the element referenced with aria-describedby on the host', async ({
      page,
    }) => {
      await page.setContent(
        `
        <span id="custom-description">We never share your email</span>
        <ion-textarea label="Email" aria-describedby="custom-description"></ion-textarea>
        `,
        config
      );

      await expect(page.locator('ion-textarea textarea')).toHaveAccessibleDescription('We never share your email');
    });

    test('native textarea should update its name when the referenced element text changes', async ({ page }) => {
      await page.setContent(
        `
        <span id="custom-label">Work email</span>
        <ion-textarea label="Email" aria-labelledby="custom-label"></ion-textarea>
        `,
        config
      );

      const native = page.locator('ion-textarea textarea');
      await expect(native).toHaveAccessibleName('Work email');

      await page.locator('#custom-label').evaluate((el: HTMLElement) => {
        el.firstChild!.nodeValue = 'Personal email';
      });

      await expect(native).toHaveAccessibleName('Personal email');
    });

    test('native textarea should keep its label and helper text when the referenced elements do not exist', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-textarea label="Email" helper-text="Enter your email" aria-labelledby="missing-label" aria-describedby="missing-description"></ion-textarea>
        `,
        config
      );

      const native = page.locator('ion-textarea textarea');
      await expect(native).toHaveAccessibleName('Email');
      await expect(native).toHaveAccessibleDescription('Enter your email');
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
