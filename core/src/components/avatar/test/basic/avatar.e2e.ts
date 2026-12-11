import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * Avatar does not test RTL behaviors.
 * Usages of Avatar in slots are tested in components that use Avatar.
 */
configs({ directions: ['ltr'], modes: ['ionic-md', 'md', 'ios'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('avatar: basic'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.goto(`/src/components/avatar/test/basic`, config);

      const avatar = page.locator('#avatar');
      const avatarChip = page.locator('#avatar-chip');
      const avatarItemStart = page.locator('#avatar-item-start');
      const avatarItemEnd = page.locator('#avatar-item-end');

      await expect(avatar).toHaveScreenshot(screenshot(`avatar-diff`));
      await expect(avatarChip).toHaveScreenshot(screenshot(`avatar-chip-diff`));
      await expect(avatarItemStart).toHaveScreenshot(screenshot(`avatar-item-start-diff`));
      await expect(avatarItemEnd).toHaveScreenshot(screenshot(`avatar-item-end-diff`));
    });

    test('should show the background when the image fails to load', async ({ page }) => {
      await page.setContent(
        `
          <style>
            #container {
              display: flex;
              gap: 10px;

              width: max-content;
            }
          </style>

          <div id="container">
            <ion-avatar>
              <img src="/src/components/avatar/test/missing.svg" alt="" />
            </ion-avatar>
            <ion-avatar>
              <ion-img src="/src/components/avatar/test/missing.svg" alt=""></ion-img>
            </ion-avatar>
          </div>
        `,
        config
      );

      await page.waitForFunction(() => {
        const images = [
          ...document.querySelectorAll('img'),
          ...[...document.querySelectorAll('ion-img')].map((el) => el.shadowRoot?.querySelector('img')),
        ];

        return images.every((img) => img?.complete && img.naturalWidth === 0);
      });

      const container = page.locator('#container');

      await expect(container).toHaveScreenshot(screenshot(`avatar-image-error`));
    });
  });
});

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('avatar: skeleton text'), () => {
    test('should not apply the initials padding to skeleton text', async ({ page }) => {
      await page.setContent(
        `
          <style>
            ion-avatar {
              --ion-avatar-size-medium-initials-padding-start: 8px;
              --ion-avatar-size-medium-initials-padding-end: 8px;
            }
          </style>

          <ion-avatar>
            <ion-skeleton-text></ion-skeleton-text>
          </ion-avatar>
        `,
        config
      );

      const avatar = page.locator('ion-avatar');
      const skeleton = page.locator('ion-avatar ion-skeleton-text');

      const avatarBox = await avatar.boundingBox();
      const skeletonBox = await skeleton.boundingBox();

      expect(skeletonBox!.width).toBe(avatarBox!.width);
    });

    test('should update its classes when skeleton text is replaced by an image', async ({ page }) => {
      await page.setContent(
        `
          <ion-avatar>
            <ion-skeleton-text></ion-skeleton-text>
          </ion-avatar>
        `,
        config
      );

      const avatar = page.locator('ion-avatar');

      await expect(avatar).toHaveClass(/avatar-skeleton/);

      await avatar.evaluate((el: HTMLElement) => {
        const img = document.createElement('img');
        img.src = '/src/components/avatar/test/avatar.svg';
        el.querySelector('ion-skeleton-text')!.replaceWith(img);
      });

      await expect(avatar).toHaveClass(/avatar-image/);
      await expect(avatar).not.toHaveClass(/avatar-skeleton/);
    });
  });

  test.describe(title('avatar: image'), () => {
    test('should show the background when the image failed before it was added', async ({ page }) => {
      await page.setContent(
        `
          <ion-avatar>
            <ion-skeleton-text></ion-skeleton-text>
          </ion-avatar>
        `,
        config
      );

      const avatar = page.locator('ion-avatar');

      /**
       * The image fails before it is in the avatar, so the
       * avatar never receives its `error` event.
       */
      await avatar.evaluate(async (el: HTMLElement) => {
        const img = document.createElement('img');

        await new Promise((resolve) => {
          img.onerror = resolve;
          img.src = '/src/components/avatar/test/missing.svg';
        });

        el.querySelector('ion-skeleton-text')!.replaceWith(img);
      });

      await expect(avatar).toHaveClass(/avatar-image-failed/);
    });
  });
});
