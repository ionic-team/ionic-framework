import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'], palettes: ['light', 'dark'] }).forEach(({ title, config }) => {
  test.describe(title('range: a11y'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-range value="50"><span slot="label">my label</span></ion-range>
          <ion-range label="my label"></ion-range>
          <ion-range aria-label="my aria label"></ion-range>
          <ion-range>
            <span slot="label">temperature</span>
            <ion-icon name="snow" slot="start" aria-hidden="true"></ion-icon>
            <ion-icon name="flame" slot="end" aria-hidden="true"></ion-icon>
          </ion-range>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('should tell the two knobs of a range apart', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-range id="visible-label" dual-knobs="true" label="Price"></ion-range>
          <ion-range id="aria-label" dual-knobs="true" aria-label="Distance"></ion-range>
        </main>
      `,
        config
      );

      const withVisibleLabel = page.locator('#visible-label');
      await withVisibleLabel.evaluate((el: HTMLIonRangeElement) => (el.value = { lower: 20, upper: 80 }));
      const withAriaLabel = page.locator('#aria-label');
      await withAriaLabel.evaluate((el: HTMLIonRangeElement) => (el.value = { lower: 20, upper: 80 }));
      await page.waitForChanges();

      /**
       * The visible label wraps the knobs, so their values are part of the
       * name too ("Price 20 80 minimum"). Only the start and the end of the
       * name are checked here.
       */
      await expect(withVisibleLabel.getByRole('slider', { name: /^Price.*minimum$/ })).toHaveCount(1);
      await expect(withVisibleLabel.getByRole('slider', { name: /^Price.*maximum$/ })).toHaveCount(1);
      await expect(withAriaLabel.getByRole('slider', { name: 'Distance minimum' })).toHaveCount(1);
      await expect(withAriaLabel.getByRole('slider', { name: 'Distance maximum' })).toHaveCount(1);
    });

    /**
     * Kept apart from the test above: in Firefox the page crashes when axe
     * runs after the name of a slider with a visible label was queried.
     */
    test('should not have accessibility violations with two knobs', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-range dual-knobs="true" label="Price"></ion-range>
          <ion-range dual-knobs="true" aria-label="Distance"></ion-range>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('range: a11y'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.setContent(
        `<ion-app>
          <ion-content>
            <ion-range min="0" max="100" value="80" aria-label="Range"></ion-range>
          </ion-content>
        </ion-app>
          `,
        config
      );

      const range = page.locator('ion-range');
      const rangeHandle = range.locator('.range-knob-handle');

      await rangeHandle.evaluate((el) => el.classList.add('ion-focused'));
      await page.waitForChanges();

      await expect(range).toHaveScreenshot(screenshot(`range-focus`));

      const box = (await rangeHandle.boundingBox())!;
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;

      await page.mouse.move(centerX, centerY);
      await page.mouse.down();
      await page.waitForChanges();

      await expect(range).toHaveScreenshot(screenshot(`range-active`));
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('with pin'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.setContent(
        `<ion-app>
          <ion-content>
            <ion-range min="0" max="100" value="50" pin="true" aria-label="Range"></ion-range>
          </ion-content>
        </ion-app>
        `,
        config
      );

      const range = page.locator('ion-range');
      const rangeHandle = range.locator('.range-knob-handle');

      await rangeHandle.evaluate((el) => el.classList.add('ion-focused'));
      await page.waitForChanges();

      await expect(range).toHaveScreenshot(screenshot(`range-focus-with-pin`));
    });
  });

  test.describe(title('range: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      // Capture both icons and text in the start/end slots
      await page.setContent(
        `
        <style>
          html {
            font-size: 310%;
          }
        </style>
        <ion-range value="50" label="Label" pin="true">
          <ion-icon name="snow" slot="start" aria-hidden="true"></ion-icon>
          <div name="snow" slot="end" aria-hidden="true">Warm</div>
        </ion-range>
      `,
        config
      );

      const range = page.locator('ion-range');
      const rangeHandle = range.locator('.range-knob-handle');

      // Capture the range pin in screenshots
      await rangeHandle.evaluate((el) => el.classList.add('ion-focused'));
      await page.waitForChanges();

      await expect(range).toHaveScreenshot(screenshot(`range-scale`));
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('range: accessibility tree'), () => {
    test('should expose the name and value', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-range label="Volume" value="40"></ion-range>
          <ion-range aria-label="Aria label" value="10"></ion-range>
          <ion-range label="Brightness" pin="true" ticks="true" snaps="true" step="10" value="50"></ion-range>
          <ion-range label="Price" dual-knobs="true"></ion-range>
          <ion-range label="Disabled" disabled="true" value="20"></ion-range>
        </main>
      `,
        config
      );

      // TODO(FW-8173): the slider names should not include the value
      // TODO(FW-7029): the label should not also be exposed as text
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - text: Volume
          - slider "Volume 40"
          - slider "Aria label"
          - text: Brightness
          - slider "Brightness 50": "50"
          - text: Price
          - slider "Price 0 0 minimum"
          - slider "Price 0 0 maximum"
          - text: Disabled
          - slider "Disabled 20" [disabled]
      `);
    });
  });
});
