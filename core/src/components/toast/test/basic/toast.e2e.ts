import type { Locator } from '@playwright/test';
import { expect } from '@playwright/test';
import type { E2EPage, E2EPageOptions, ScreenshotFn, EventSpy } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

class ToastFixture {
  readonly page: E2EPage;

  private ionToastDidPresent!: EventSpy;

  constructor(page: E2EPage) {
    this.page = page;
  }

  async goto(config: E2EPageOptions) {
    const { page } = this;
    await page.goto(`/src/components/toast/test/basic`, config);
    this.ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
  }

  async openToast(selector: string) {
    const { page, ionToastDidPresent } = this;
    const button = page.locator(selector);
    await button.click();

    await ionToastDidPresent.next();

    return {
      toast: page.locator('ion-toast'),
      container: page.locator('ion-toast .toast-container'),
    };
  }

  async screenshot(screenshotModifier: string, screenshot: ScreenshotFn, el?: Locator) {
    const { page } = this;

    const screenshotString = screenshot(`toast-${screenshotModifier}`);

    if (el === undefined) {
      await expect(page).toHaveScreenshot(screenshotString);
    } else {
      await expect(el).toHaveScreenshot(screenshotString);
    }
  }
}

/**
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios', 'md', 'ionic-md', 'ionic-ios'], directions: ['ltr'] }).forEach(
  ({ title, screenshot, config }) => {
    test.describe(title('toast: position rendering'), () => {
      let toastFixture: ToastFixture;
      test.beforeEach(async ({ page }) => {
        toastFixture = new ToastFixture(page);
        await toastFixture.goto(config);
      });
      test('should render toast at the top', async () => {
        await toastFixture.openToast('#show-top-toast');
        await toastFixture.screenshot('top', screenshot);
      });
      test('should render toast at the middle', async () => {
        await toastFixture.openToast('#show-middle-toast');
        await toastFixture.screenshot('middle', screenshot);
      });
      test('should render toast at the bottom', async () => {
        await toastFixture.openToast('#show-bottom-toast');
        await toastFixture.screenshot('bottom', screenshot);
      });
    });
  }
);

/**
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios', 'md', 'ionic-md'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('toast: color rendering'), () => {
    test('should set color correctly', async ({ page }) => {
      const toastFixture = new ToastFixture(page);
      await toastFixture.goto(config);
      const { container } = await toastFixture.openToast('#color-toast');
      await toastFixture.screenshot('color', screenshot, container);
    });
  });

  test.describe(title('toast: text wrapping'), () => {
    test('should wrap text correctly', async ({ page }) => {
      const toastFixture = new ToastFixture(page);
      await toastFixture.goto(config);
      const { container } = await toastFixture.openToast('#two-line-toast');
      await toastFixture.screenshot('text', screenshot, container);
    });
  });
});

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  /**
   * Translucency only works on iOS
   */
  test.describe(title('toast: translucency'), () => {
    test('should set translucency correctly', async ({ page }) => {
      const toastFixture = new ToastFixture(page);
      await toastFixture.goto(config);

      const { container } = await toastFixture.openToast('#translucent-toast');
      await toastFixture.screenshot('translucent', screenshot, container);
    });

    // TODO(FW-6220): investigate why backdrop filter is not being captured in screenshot
    test('should set translucency correctly when color is provided', async ({ page }) => {
      const toastFixture = new ToastFixture(page);
      await toastFixture.goto(config);

      const { container } = await toastFixture.openToast('#translucent-color-toast');
      await toastFixture.screenshot('translucent-color', screenshot, container);
    });
  });

  /**
   * This functionality has no mode specific logic.
   */
  test.describe(title('toast: properties'), () => {
    let toastFixture: ToastFixture;
    test.beforeEach(async ({ page }) => {
      toastFixture = new ToastFixture(page);

      await toastFixture.goto(config);
    });

    test('should correctly set custom class', async () => {
      const { toast } = await toastFixture.openToast('#custom-class-toast');
      await expect(toast).toHaveClass(/my-custom-class/);
    });
  });
});

configs({ modes: ['ios', 'md', 'ionic-md'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('toast: rendering'), () => {
    let toastFixture: ToastFixture;
    test.beforeEach(async ({ page }) => {
      toastFixture = new ToastFixture(page);
      await toastFixture.goto(config);
    });

    test('should set buttons correctly', async () => {
      const { container } = await toastFixture.openToast('#custom-action-buttons-toast');
      await toastFixture.screenshot('buttons', screenshot, container);
    });

    test('should set start/end positioning correctly', async () => {
      const { container } = await toastFixture.openToast('#toast-start-and-end');
      await toastFixture.screenshot('start-end', screenshot, container);
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toast: cancel buttons'), () => {
    test.beforeEach(async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/23037',
      });

      await page.setContent(
        `
          <ion-toast message="Changes saved"></ion-toast>

          <script>
            window.handlerCalls = [];
            const toast = document.querySelector('ion-toast');
            toast.buttons = [
              { text: 'Dismiss', role: 'cancel', handler: () => window.handlerCalls.push('first') },
              { text: 'Close', role: 'cancel', handler: () => window.handlerCalls.push('second') },
            ];
          </script>
        `,
        config
      );

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      await page.locator('ion-toast').evaluate((el: HTMLIonToastElement) => el.present());
      await ionToastDidPresent.next();
    });

    test('should run the handler of the pressed cancel button', async ({ page }) => {
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      await page.locator('ion-toast .toast-button').nth(1).click();
      await ionToastDidDismiss.next();

      expect(await page.evaluate(() => (window as any).handlerCalls)).toEqual(['second']);
    });

    test('should run the first cancel handler when dismissed with the cancel role', async ({ page }) => {
      const ionToastDidDismiss = await page.spyOnEvent('ionToastDidDismiss');

      await page.locator('ion-toast').evaluate((el: HTMLIonToastElement) => el.dismiss(undefined, 'cancel'));
      await ionToastDidDismiss.next();

      expect(await page.evaluate(() => (window as any).handlerCalls)).toEqual(['first']);
    });
  });
});
