import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('list: inset'), () => {
    test('should only hide the final separator when a sliding item precedes a plain item', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/29034',
      });

      await page.setContent(
        `
        <ion-list inset="true">
          <ion-item-sliding>
            <ion-item lines="inset">Sliding</ion-item>
            <ion-item-options>
              <ion-item-option>Delete</ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
          <ion-item lines="inset">Plain</ion-item>
        </ion-list>
      `,
        config
      );

      const rows = page.locator('ion-item [part="inner"]');
      await expect(rows.first()).not.toHaveCSS('border-bottom-width', '0px');
      await expect(rows.last()).toHaveCSS('border-bottom-width', '0px');
    });

    test('should keep the separator before a terminal group of mixed items', async ({ page }) => {
      await page.setContent(
        `
        <ion-list inset="true">
          <ion-item lines="inset">First</ion-item>
          <ion-item-group>
            <ion-item-sliding>
              <ion-item lines="inset">Sliding</ion-item>
              <ion-item-options>
                <ion-item-option>Delete</ion-item-option>
              </ion-item-options>
            </ion-item-sliding>
            <ion-item lines="inset">Last</ion-item>
          </ion-item-group>
          <template></template>
        </ion-list>
      `,
        config
      );

      const rows = page.locator('ion-item [part="inner"]');
      await expect(rows.first()).not.toHaveCSS('border-bottom-width', '0px');
      await expect(rows.nth(1)).not.toHaveCSS('border-bottom-width', '0px');
      await expect(rows.last()).toHaveCSS('border-bottom-width', '0px');
    });

    test('should keep the separator between wrapped sibling groups', async ({ page }) => {
      await page.setContent(
        `
        <ion-list inset="true">
          <div>
            <ion-item-group>
              <ion-item-divider>Section</ion-item-divider>
              <ion-item lines="inset">First</ion-item>
            </ion-item-group>
            <ion-item-group>
              <ion-item-sliding>
                <ion-item lines="inset">Last</ion-item>
                <ion-item-options>
                  <ion-item-option>Delete</ion-item-option>
                </ion-item-options>
              </ion-item-sliding>
            </ion-item-group>
          </div>
        </ion-list>
      `,
        config
      );

      const rows = page.locator('ion-item [part="inner"]');
      await expect(rows.first()).not.toHaveCSS('border-bottom-width', '0px');
      await expect(rows.last()).toHaveCSS('border-bottom-width', '0px');
    });

    test('should render full lines while allowing for overrides', async ({ page }) => {
      await page.setContent(
        `
        <ion-content color="primary">
          <div class="wrapper" style="display: flex">
            <ion-list inset="true" style="width: 100%" lines="full">
              <ion-item>
                <ion-input aria-label="Input" value="Input Text"></ion-input>
              </ion-item>
              <ion-item>Pokémon Yellow</ion-item>
              <ion-item lines="inset">Super Metroid (with Inset Line)</ion-item>
              <ion-item lines="none">Mega Man X (with No Line)</ion-item>
              <ion-item>The Legend of Zelda</ion-item>
              <ion-item lines="full">Halo</ion-item>
            </ion-list>
          </div>
        </ion-content>
      `,
        config
      );

      const listWrapper = page.locator('.wrapper');

      await expect(listWrapper).toHaveScreenshot(screenshot(`list-inset-full-lines`));
    });
    test('should render inset lines while allowing for overrides', async ({ page }) => {
      await page.setContent(
        `
        <ion-content color="primary">
          <div class="wrapper" style="display: flex">
            <ion-list inset="true" style="width: 100%" lines="inset">
              <ion-item>
                <ion-input aria-label="Input" value="Input Text"></ion-input>
              </ion-item>
              <ion-item>Pokémon Yellow</ion-item>
              <ion-item lines="full">Super Metroid (with Full Line)</ion-item>
              <ion-item lines="none">Mega Man X (with No Line)</ion-item>
              <ion-item>The Legend of Zelda</ion-item>
              <ion-item lines="full">Halo</ion-item>
            </ion-list>
          </div>
        </ion-content>
      `,
        config
      );

      const listWrapper = page.locator('.wrapper');

      await expect(listWrapper).toHaveScreenshot(screenshot(`list-inset-inset-lines`));
    });
    test('should render no lines while allowing for overrides', async ({ page }) => {
      await page.setContent(
        `
        <ion-content color="primary">
          <div class="wrapper" style="display: flex">
            <ion-list inset="true" style="width: 100%" lines="none">
              <ion-item>
                <ion-input aria-label="Input" value="Input Text"></ion-input>
              </ion-item>
              <ion-item>Pokémon Yellow</ion-item>
              <ion-item lines="full">Super Metroid (with Full Line)</ion-item>
              <ion-item lines="inset">Mega Man X (with Inset Line)</ion-item>
              <ion-item>The Legend of Zelda</ion-item>
              <ion-item lines="full">Halo</ion-item>
            </ion-list>
          </div>
        </ion-content>
      `,
        config
      );

      const listWrapper = page.locator('.wrapper');

      await expect(listWrapper).toHaveScreenshot(screenshot(`list-inset-no-lines`));
    });
  });
});
