import { test, expect } from '@playwright/test';

test.describe('Standalone Inputs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/standalone/standalone-inputs');
  });

  test('should support ion-input clearInputIcon', async ({ page }) => {
    const input = page.locator('ion-input#input-clear-input-icon');

    // The custom clear icon should be set on the element.
    await expect.poll(() => input.evaluate((el: HTMLIonInputElement) => el.clearInputIcon)).toBe('close-circle');

    // The clear button should render the custom icon.
    await expect
      .poll(() =>
        input.evaluate((el: HTMLIonInputElement) => {
          const icon = el.querySelector('ion-icon') as { icon?: string } | null;
          return icon ? icon.icon : null;
        })
      )
      .toBe('close-circle');
  });

  test('should support ion-checkbox alignment and required', async ({ page }) => {
    const checkbox = page.locator('ion-checkbox#checkbox-required');

    await expect.poll(() => checkbox.evaluate((el: HTMLIonCheckboxElement) => el.alignment)).toBe('start');
    await expect.poll(() => checkbox.evaluate((el: HTMLIonCheckboxElement) => el.required)).toBe(true);
  });

  test('should support ion-toggle alignment and required', async ({ page }) => {
    const toggle = page.locator('ion-toggle#toggle-required');

    await expect.poll(() => toggle.evaluate((el: HTMLIonToggleElement) => el.alignment)).toBe('start');
    await expect.poll(() => toggle.evaluate((el: HTMLIonToggleElement) => el.required)).toBe(true);
  });

  test('should support ion-select required', async ({ page }) => {
    const select = page.locator('ion-select#select-required');

    await expect.poll(() => select.evaluate((el: HTMLIonSelectElement) => el.required)).toBe(true);
  });

  test('should support ion-searchbar autocapitalize, maxlength and minlength', async ({ page }) => {
    const searchbar = page.locator('ion-searchbar#searchbar-inputs');

    await expect.poll(() => searchbar.evaluate((el: HTMLIonSearchbarElement) => el.autocapitalize)).toBe('words');
    await expect.poll(() => searchbar.evaluate((el: HTMLIonSearchbarElement) => el.maxlength)).toBe(5);
    await expect.poll(() => searchbar.evaluate((el: HTMLIonSearchbarElement) => el.minlength)).toBe(2);

    // The values should also reach the native input element.
    await expect
      .poll(() =>
        searchbar.evaluate((el: HTMLIonSearchbarElement) => {
          const nativeInput = el.querySelector('input');
          return nativeInput?.getAttribute('autocapitalize') ?? null;
        })
      )
      .toBe('words');
  });
});
