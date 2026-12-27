import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

const testAria = async (page: E2EPage, buttonID: string, expectedAriaLabelledBy: string | null) => {
  const didPresent = await page.spyOnEvent('ionActionSheetDidPresent');
  const button = page.locator(`#${buttonID}`);

  await button.click();
  await didPresent.next();

  const actionSheet = page.locator('ion-action-sheet');

  /**
   * expect().toHaveAttribute() can't check for a null value, so grab and check
   * the value manually instead.
   */
  const ariaLabelledBy = await actionSheet.getAttribute('aria-labelledby');

  expect(ariaLabelledBy).toBe(expectedAriaLabelledBy);
};

const testAriaButton = async (
  page: E2EPage,
  buttonID: string,
  expectedAriaLabelledBy: string,
  expectedAriaLabel: string
) => {
  const didPresent = await page.spyOnEvent('ionActionSheetDidPresent');

  const button = page.locator(`#${buttonID}`);
  await button.click();

  await didPresent.next();

  const actionSheetButton = page.locator('ion-action-sheet .action-sheet-button');

  await expect(actionSheetButton).toHaveAttribute('aria-labelledby', expectedAriaLabelledBy);
  await expect(actionSheetButton).toHaveAttribute('aria-label', expectedAriaLabel);
};

configs({ directions: ['ltr'], palettes: ['dark', 'light'] }).forEach(({ config, title }) => {
  test.describe(title('action-sheet: Axe testing'), () => {
    test('should not have accessibility violations when header is defined', async ({ page }) => {
      await page.setContent(
        `
          <ion-action-sheet></ion-action-sheet>

          <script>
            const actionSheet = document.querySelector('ion-action-sheet');
            actionSheet.header = 'Header';
            actionSheet.subHeader = 'Subtitle';
            actionSheet.buttons = ['Confirm'];
          </script>
        `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('action-sheet: aria attributes'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/src/components/action-sheet/test/a11y`, config);
    });

    test('should have aria-labelledby when header is set', async ({ page }) => {
      await testAria(page, 'bothHeaders', 'action-sheet-1-header');
    });

    test('should not have aria-labelledby when header is not set', async ({ page }) => {
      await testAria(page, 'noHeaders', null);
    });

    test('should allow for manually specifying aria attributes', async ({ page }) => {
      await testAria(page, 'customAria', 'Custom title');
    });

    test('should have aria-labelledby and aria-label added to the button when htmlAttributes is set', async ({
      page,
    }) => {
      await testAriaButton(page, 'ariaLabelButton', 'close-label', 'close button');
    });

    test('should have aria-labelledby and aria-label added to the cancel button when htmlAttributes is set', async ({
      page,
    }) => {
      await testAriaButton(page, 'ariaLabelCancelButton', 'cancel-label', 'cancel button');
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('action-sheet: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 36px;
          }
        </style>

        <ion-action-sheet></ion-action-sheet>

        <script>
          const actionSheet = document.querySelector('ion-action-sheet');
          actionSheet.header = 'Header';
          actionSheet.subHeader = 'Sub Header';
          actionSheet.buttons = ['Ok', { role: 'cancel', text: 'Cancel' }];
        </script>
      `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      await expect(actionSheet).toHaveScreenshot(screenshot(`action-sheet-scale`));
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('action-sheet: radio buttons'), () => {
    test('should render action sheet with radio buttons correctly', async ({ page }) => {
      await page.goto(`/src/components/action-sheet/test/a11y`, config);

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const button = page.locator('#radioButtons');

      await button.click();
      await ionActionSheetDidPresent.next();

      const actionSheet = page.locator('ion-action-sheet');

      const radioButtons = actionSheet.locator('.action-sheet-button[role="radio"]');
      await expect(radioButtons).toHaveCount(2);
    });

    test('should navigate radio buttons with keyboard', async ({ page, pageUtils }) => {
      await page.goto(`/src/components/action-sheet/test/a11y`, config);

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const button = page.locator('#radioButtons');

      await button.click();
      await ionActionSheetDidPresent.next();

      // Focus on the radios
      await pageUtils.pressKeys('Tab');

      // Verify the first focusable radio button is focused
      let focusedElement = await page.evaluate(() => document.activeElement?.textContent?.trim());
      expect(focusedElement).toBe('Option 2');

      // Navigate to the next radio button
      await page.keyboard.press('ArrowDown');

      // Verify the first radio button is focused again (wrap around)
      focusedElement = await page.evaluate(() => document.activeElement?.textContent?.trim());
      expect(focusedElement).toBe('Option 1');

      // Navigate to the next radio button
      await page.keyboard.press('ArrowDown');

      // Navigate to the cancel button
      await pageUtils.pressKeys('Tab');

      focusedElement = await page.evaluate(() => document.activeElement?.textContent?.trim());
      expect(focusedElement).toBe('Cancel');
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('action-sheet: accessibility tree'), () => {
    test('should expose the dialog with its title and buttons', async ({ page }) => {
      await page.setContent(
        `
        <ion-action-sheet header="Albums" sub-header="Choose an action"></ion-action-sheet>

        <script>
          const actionSheet = document.querySelector('ion-action-sheet');
          actionSheet.buttons = [
            { text: 'Delete', role: 'destructive', icon: 'trash' },
            { text: 'Share', icon: 'share' },
            { text: 'Cancel', role: 'cancel' },
          ];
        </script>
      `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');

      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());
      await ionActionSheetDidPresent.next();

      await expect(actionSheet).toMatchAriaSnapshot(`
        - dialog "Albums Choose an action":
          - /children: deep-equal
          - text: Albums Choose an action
          - button "Delete"
          - button "Share"
          - button "Cancel"
      `);
    });
  });
});
