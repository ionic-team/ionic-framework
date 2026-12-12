import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'], modes: ['ionic-md', 'md', 'ios'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('avatar: shape'), () => {
    ['soft', 'round', 'rectangular'].forEach((shape) => {
      test(`should not have visual regressions with the ${shape} shape`, async ({ page }) => {
        /**
         * The radius can change with the size, so every size
         * is shown. The skeleton text checks that the avatar
         * rounds its slotted skeleton to match.
         */
        const rows = ['xxsmall', 'xsmall', 'small', 'medium', 'large', 'xlarge']
          .map(
            (size) => `
              <div class="row">
                <ion-avatar shape="${shape}" size="${size}">${size === 'xxsmall' ? 'A' : 'AB'}</ion-avatar>
                <ion-avatar shape="${shape}" size="${size}">
                  <img src="/src/components/avatar/test/avatar.svg" />
                </ion-avatar>
                <ion-avatar shape="${shape}" size="${size}">
                  <ion-skeleton-text></ion-skeleton-text>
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

        await expect(container).toHaveScreenshot(screenshot(`avatar-shape-${shape}`));
      });
    });
  });
});
