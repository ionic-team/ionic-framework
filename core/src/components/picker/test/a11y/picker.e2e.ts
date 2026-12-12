import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ title, config }) => {
  test.describe(title('picker: a11y'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.goto(`/src/components/picker/test/a11y`, config);

      const results = await new AxeBuilder({ page }).disableRules('color-contrast').analyze();

      expect(results.violations).toEqual([]);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('picker: accessibility tree'), () => {
    test('should expose each column as a slider with its options', async ({ page }) => {
      await page.setContent(
        `
        <ion-picker>
          <ion-picker-column aria-label="Select a month" value="2">
            <ion-picker-column-option value="1">January</ion-picker-column-option>
            <ion-picker-column-option value="2">February</ion-picker-column-option>
            <ion-picker-column-option value="3" disabled="true">March</ion-picker-column-option>
          </ion-picker-column>
          <ion-picker-column value="b">
            <ion-picker-column-option value="a">First</ion-picker-column-option>
            <ion-picker-column-option value="b" aria-label="Second option">Second</ion-picker-column-option>
          </ion-picker-column>
        </ion-picker>
      `,
        config
      );

      const picker = page.locator('ion-picker');

      // TODO(FW-8199): add [disabled] to March once the option exposes it
      await expect(picker).toMatchAriaSnapshot(`
        - /children: deep-equal
        - slider "Select a month":
          - button "January"
          - button "February"
          - button "March"
        - slider "Select a value":
          - button "First"
          - button "Second option": Second
      `);

      /**
       * Aria snapshots do not include aria-valuetext, which is
       * what screen readers announce as the selected value.
       */
      await expect(picker.getByRole('slider', { name: 'Select a month' })).toHaveAttribute(
        'aria-valuetext',
        'February'
      );
      await expect(picker.getByRole('slider', { name: 'Select a value' })).toHaveAttribute(
        'aria-valuetext',
        'Second option'
      );
    });
  });
});
