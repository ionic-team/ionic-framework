import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import { testSlidingItem } from '../test.utils';

configs({ directions: ['ltr'], palettes: ['light', 'dark'] }).forEach(({ title, config }) => {
  test.describe(title('item-sliding: a11y for ion-color()'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-item-sliding id="axe">
            <ion-item>
              <ion-label>Sliding Item with End Options</ion-label>
            </ion-item>

            <ion-item-options>
              <ion-item-option>Favorite</ion-item-option>
              <ion-item-option class="ion-activated">Activated</ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
        </main>
      `,
        config
      );

      await page.locator(`#axe`).evaluate(async (el: HTMLIonItemSlidingElement) => {
        await el.open('end');
      });

      await page.waitForChanges();

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test('should not have accessibility violations inside a list with the options open', async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-list>
            <ion-item-sliding id="axe">
              <ion-item-options side="start">
                <ion-item-option>Archive</ion-item-option>
              </ion-item-options>

              <ion-item>
                <ion-label>Sliding Item with Start and End Options</ion-label>
              </ion-item>

              <ion-item-options side="end">
                <ion-item-option>Favorite</ion-item-option>
              </ion-item-options>
            </ion-item-sliding>

            <ion-item>
              <ion-label>Item</ion-label>
            </ion-item>
          </ion-list>
        </main>
      `,
        config
      );

      const itemSliding = page.locator('#axe');

      for (const side of ['start', 'end'] as const) {
        await itemSliding.evaluate(async (el: HTMLIonItemSlidingElement, sideToOpen) => {
          await el.open(sideToOpen);
        }, side);

        await page.waitForChanges();

        /**
         * The options are siblings of the item, so the sliding item has to be the
         * list item for them not to be children of the list that are not list items.
         */
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      }
    });
  });
});

/**
 * This behavior does not vary across directions
 */
configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('item-sliding: font scaling'), () => {
    test('should scale text on larger font sizes', async ({ page }) => {
      await page.setContent(
        `
        <style>
          html {
            font-size: 310%;
          }
        </style>

        <ion-item-sliding id="fontScaling">
          <ion-item>
            <ion-label>Item Sliding</ion-label>
          </ion-item>
          <ion-item-options>
            <ion-item-option color="danger">
              <ion-icon slot="start" name="trash"></ion-icon>
              Delete
            </ion-item-option>
          </ion-item-options>
        </ion-item-sliding>
      `,
        config
      );

      await testSlidingItem(page, 'fontScaling', 'scale', screenshot);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('item-sliding: accessibility tree'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <main>
          <ion-list>
            <ion-item-sliding>
              <ion-item>
                <ion-label>Inbox message</ion-label>
              </ion-item>
              <ion-item-options side="start">
                <ion-item-option>Pin</ion-item-option>
              </ion-item-options>
              <ion-item-options side="end">
                <ion-item-option>Archive</ion-item-option>
                <ion-item-option color="danger">Delete</ion-item-option>
              </ion-item-options>
            </ion-item-sliding>
          </ion-list>
        </main>
      `,
        config
      );
    });

    test('should not expose the options when the item is closed', async ({ page }) => {
      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - list:
            - listitem: Inbox message
      `);
    });

    test('should expose only the open side options', async ({ page }) => {
      await page.locator('ion-item-sliding').evaluate((el: HTMLIonItemSlidingElement) => el.open('end'));
      await page.waitForChanges();

      await expect(page.locator('main')).toMatchAriaSnapshot(`
        - main:
          - /children: deep-equal
          - list:
            - listitem:
              - text: Inbox message
              - button "Archive"
              - button "Delete"
      `);
    });
  });
});
