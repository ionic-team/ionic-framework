import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ config, title }) => {
  test.describe(title('breadcrumbs: axe'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.goto(`/src/components/breadcrumbs/test/a11y`, config);

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('breadcrumbs: accessibility tree'), () => {
    test('should expose only the visible breadcrumbs and the collapsed indicator', async ({ page }) => {
      await page.setContent(
        `
        <ion-breadcrumbs max-items="4">
          <ion-breadcrumb href="#">Home</ion-breadcrumb>
          <ion-breadcrumb>Electronics</ion-breadcrumb>
          <ion-breadcrumb>Photography</ion-breadcrumb>
          <ion-breadcrumb>Cameras</ion-breadcrumb>
          <ion-breadcrumb>Film</ion-breadcrumb>
          <ion-breadcrumb>35 mm</ion-breadcrumb>
        </ion-breadcrumbs>
      `,
        config
      );

      const breadcrumbs = page.locator('ion-breadcrumbs');

      // Separators should not be announced
      await expect(breadcrumbs).toMatchAriaSnapshot(`
        - /children: equal
        - link "Home"
        - button "Show more breadcrumbs"
        - text: 35 mm
      `);
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('breadcrumbs: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 36px;
          }
        </style>

        <ion-breadcrumbs max-items="2" items-before-collapse="1">
          <ion-breadcrumb>Home</ion-breadcrumb>
          <ion-breadcrumb>Electronics</ion-breadcrumb>
          <ion-breadcrumb>Photography</ion-breadcrumb>
        </ion-breadcrumbs>
      `,
        config
      );

      const breadcrumbs = page.locator('ion-breadcrumbs');

      await expect(breadcrumbs).toHaveScreenshot(screenshot(`breadcrumbs-scale`));
    });
  });
});
