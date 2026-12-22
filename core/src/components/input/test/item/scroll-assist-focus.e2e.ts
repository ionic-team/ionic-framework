import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * Scroll assist is only enabled by default in iOS mode, and its focus
 * handling does not vary across directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: scroll assist focus'), () => {
    const setup = async (page: E2EPage) => {
      const longText = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(40);
      await page.setContent(
        `
        <ion-app>
          <ion-content>
            <p style="padding: 16px;">${longText}</p>
            <ion-item id="target">
              <ion-input label="Name" value="George" clear-input="true"></ion-input>
            </ion-item>
            <p style="padding: 16px;">${longText}</p>
          </ion-content>
        </ion-app>
        `,
        config
      );
    };

    /**
     * Positions the target near the bottom of the viewport so scroll assist
     * relocates the input instead of skipping it.
     */
    const positionTargetForScrollAssist = async (page: E2EPage) => {
      await page.evaluate(async () => {
        const content = document.querySelector('ion-content') as HTMLIonContentElement;
        const item = document.querySelector('#target')!;
        const scrollEl = await content.getScrollElement();
        const itemRect = item.getBoundingClientRect();
        const desiredTop = window.innerHeight - itemRect.height - 20;
        scrollEl.scrollTop += itemRect.top - desiredTop;
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      });
    };

    const flushAnimationFrames = (page: E2EPage) =>
      page.evaluate(
        () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      );

    test('should not leave the input marked to skip scroll assist after it is focused', async ({ page }) => {
      await setup(page);
      await positionTargetForScrollAssist(page);

      /**
       * Scroll assist adds a disabled clone of the input while it relocates
       * the input, so the clone is excluded.
       */
      const nativeInput = page.locator('#target ion-input input:not(.cloned-input)');
      await nativeInput.click({ force: true });
      await flushAnimationFrames(page);

      await expect(nativeInput).toBeFocused();
      await expect(nativeInput).not.toHaveAttribute('data-ionic-skip-scroll-assist');
    });

    test('should keep focus on the clear button when it is focused', async ({ page }) => {
      await setup(page);
      await positionTargetForScrollAssist(page);

      const clearButton = page.locator('#target ion-input .input-clear-icon');
      await clearButton.focus();
      await flushAnimationFrames(page);

      await expect(clearButton).toBeFocused();
    });
  });
});
