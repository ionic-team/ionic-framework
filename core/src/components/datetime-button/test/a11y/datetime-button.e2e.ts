import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * The tested behavior does not vary across directions/modes
 */
configs({ directions: ['ltr'], modes: ['ios'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('datetime-button: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 28px;
          }
        </style>
        <ion-datetime-button locale="en-US" datetime="datetime"></ion-datetime-button>
        <ion-datetime id="datetime" value="2022-01-01T06:30:00" presentation="date-time"></ion-datetime>
      `,
        config
      );

      const datetimeButton = page.locator('ion-datetime-button');

      await expect(datetimeButton).toHaveScreenshot(screenshot(`datetime-button-scale`));
    });

    test('should wrap text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 48px;
          }
        </style>
        <ion-datetime-button locale="en-US" datetime="datetime"></ion-datetime-button>
        <ion-datetime id="datetime" value="2022-01-01T06:30:00" presentation="date-time"></ion-datetime>
      `,
        config
      );

      const datetimeButton = page.locator('ion-datetime-button');

      await expect(datetimeButton).toHaveScreenshot(screenshot(`datetime-button-scale-wrap`));
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('datetime-button: accessibility tree'), () => {
    test('should expose the date and time buttons', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime-button locale="en-US" datetime="datetime"></ion-datetime-button>
        <ion-modal keep-contents-mounted="true">
          <ion-datetime id="datetime" value="2022-01-01T06:30:00" presentation="date-time"></ion-datetime>
        </ion-modal>
      `,
        config
      );

      const datetimeButton = page.locator('ion-datetime-button');

      await datetimeButton.locator('#time-button').waitFor();

      await expect(datetimeButton).toMatchAriaSnapshot(`
        - /children: deep-equal
        - button "Jan 1, 2022"
        - button "6:30 AM"
      `);
    });

    test('should expose the expanded state when the datetime is open', async ({ page }) => {
      await page.setContent(
        `
        <ion-datetime-button locale="en-US" datetime="datetime"></ion-datetime-button>
        <ion-modal keep-contents-mounted="true">
          <ion-datetime id="datetime" value="2022-01-01T06:30:00" presentation="date-time"></ion-datetime>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const datetimeButton = page.locator('ion-datetime-button');

      await datetimeButton.locator('#date-button').click();
      await ionModalDidPresent.next();

      await expect(datetimeButton).toMatchAriaSnapshot(`
        - /children: deep-equal
        - button "Jan 1, 2022" [expanded]
        - button "6:30 AM" [expanded]
      `);
    });
  });
});
