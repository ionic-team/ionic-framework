import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ionic-md', 'md', 'ios'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('avatar: size'), () => {
    test('should not have visual regressions', async ({ page }) => {
      const rows = ['xxsmall', 'xsmall', 'small', 'medium', 'large', 'xlarge']
        .map(
          (size) => `
            <div class="row">
              <ion-avatar size="${size}">${size === 'xxsmall' ? 'A' : 'AB'}</ion-avatar>
              <ion-avatar size="${size}">
                <ion-icon name="person-outline"></ion-icon>
              </ion-avatar>
              <ion-avatar size="${size}">
                <img src="/src/components/avatar/test/avatar.svg" />
              </ion-avatar>
            </div>
          `
        )
        .join('');

      await page.setContent(
        `
          <style>
            #container {
              display: flex;
              flex-direction: column;
              gap: 10px;

              width: max-content;
            }

            .row {
              display: flex;
              gap: 10px;
            }
          </style>

          <div id="container">${rows}</div>
        `,
        config
      );

      const container = page.locator('#container');

      await expect(container).toHaveScreenshot(screenshot(`avatar-size`));
    });
  });
});
