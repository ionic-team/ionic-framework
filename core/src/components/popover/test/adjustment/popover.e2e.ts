import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('popover: adjustment'), async () => {
    test('should not render the popover offscreen', async ({ page }) => {
      await page.goto('/src/components/popover/test/adjustment', config);

      /**
       * We need to click in an area where
       * there is not enough room to show the popover
       * below the click coordinates but not enough
       * room above the click coordinates that we
       * can just move the popover to without it going
       * offscreen.
       */
      await page.setViewportSize({
        width: 500,
        height: 400,
      });

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');

      await page.mouse.click(300, 300);

      await ionPopoverDidPresent.next();

      const popoverContent = page.locator('ion-popover .popover-content');
      const box = (await popoverContent.boundingBox())!;

      expect(box.y > 0).toBe(true);
    });

    test('should not turn the arrow away when a side top popover opens from a trigger near the bottom', async ({
      page,
    }) => {
      /**
       * The viewport is short enough that the popover cannot fit
       * below the trigger, but tall enough for it to fit above.
       */
      await page.setViewportSize({ width: 500, height: 400 });

      await page.setContent(
        `
        <ion-app>
          <ion-content>
            <ion-popover class="top-popover" trigger="top-trigger" side="top">
              <div style="padding: 16px">Popover content</div>
            </ion-popover>
            <button id="top-trigger" style="position: absolute; bottom: 20px; left: 20px">Open</button>
          </ion-content>
        </ion-app>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');

      await page.click('#top-trigger');

      await ionPopoverDidPresent.next();

      /**
       * A popover already above its trigger is not flipped again,
       * so the arrow keeps pointing down at the trigger.
       */
      const popover = page.locator('.top-popover');
      await expect(popover).not.toHaveClass(/popover-bottom/);
    });
  });
});
