import { expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * Returns the computed value of a property on the element inside the
 * searchbar's shadow root that exposes the given part.
 */
const getPartStyle = (searchbar: Locator, part: string, property: string) => {
  return searchbar.evaluate(
    (el: HTMLIonSearchbarElement, { part, property }) => {
      const partEl = el.shadowRoot?.querySelector(`[part="${part}"]`) as HTMLElement | null;
      if (!partEl) {
        return '';
      }
      return getComputedStyle(partEl).getPropertyValue(property);
    },
    { part, property }
  );
};

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('searchbar: custom'), () => {
    test('should allow styling the container part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-searchbar::part(container) {
            background-color: blue;
          }
        </style>

        <ion-searchbar></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      expect(await getPartStyle(searchbar, 'container', 'background-color')).toBe('rgb(0, 0, 255)');
    });

    test('should allow styling the native part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-searchbar::part(native) {
            color: red;
          }
        </style>

        <ion-searchbar value="Search value"></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      expect(await getPartStyle(searchbar, 'native', 'color')).toBe('rgb(255, 0, 0)');
    });

    test('should allow styling the search-icon part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-searchbar::part(search-icon) {
            color: green;
          }
        </style>

        <ion-searchbar></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      expect(await getPartStyle(searchbar, 'search-icon', 'color')).toBe('rgb(0, 128, 0)');
    });

    test('should allow styling the clear-button part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-searchbar::part(clear-button) {
            color: purple;
          }
        </style>

        <ion-searchbar value="Search value"></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      expect(await getPartStyle(searchbar, 'clear-button', 'color')).toBe('rgb(128, 0, 128)');
    });

    test('should allow styling the cancel-button part', async ({ page }) => {
      await page.setContent(
        `
        <style>
          ion-searchbar::part(cancel-button) {
            color: orange;
          }
        </style>

        <ion-searchbar show-cancel-button="always"></ion-searchbar>
      `,
        config
      );

      const searchbar = page.locator('ion-searchbar');

      expect(await getPartStyle(searchbar, 'cancel-button', 'color')).toBe('rgb(255, 165, 0)');
    });
  });
});
