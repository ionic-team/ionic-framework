import { expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, detachAndReattach, test } from '@utils/test/playwright';

configs({ directions: ['ltr'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('alert: basic'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/alert/test/basic', config);
    });
    test('focus trap should work correctly', async ({ page, browserName }) => {
      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';

      const alertFixture = new AlertFixture(page, screenshot);

      const alert = await alertFixture.open('#multipleButtons');
      const alertBtns = alert.locator('button');

      await page.keyboard.press(tabKey);
      await expect(alertBtns.nth(0)).toBeFocused();

      await page.keyboard.press(`Shift+${tabKey}`); // this will focus the alert-wrapper
      await page.keyboard.press(`Shift+${tabKey}`);
      await expect(alertBtns.nth(2)).toBeFocused();

      await page.keyboard.press(tabKey);
      await expect(alertBtns.nth(0)).toBeFocused();
    });

    test('should set custom attributes', async ({ page }) => {
      const alertFixture = new AlertFixture(page, screenshot);

      const alert = await alertFixture.open('#basic');
      await expect(alert.locator('.alert-wrapper')).toHaveAttribute('data-testid', 'basic-alert');
    });

    test('should dismiss when async handler resolves', async ({ page }) => {
      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      const ionAlertDidDismiss = await page.spyOnEvent('ionAlertDidDismiss');
      const ionLoadingDidDismiss = await page.spyOnEvent('ionLoadingDidDismiss');

      const alert = page.locator('ion-alert');

      await page.click('#asyncHandler');
      await ionAlertDidPresent.next();

      await page.click('.alert-button');

      await expect(alert).toBeVisible();

      await ionLoadingDidDismiss.next();
      await ionAlertDidDismiss.next();

      await expect(alert).toBeHidden();
    });
  });
});

configs().forEach(({ config, screenshot, title }) => {
  test.describe(title('should not have visual regressions'), () => {
    let alertFixture!: AlertFixture;

    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/alert/test/basic', config);
      alertFixture = new AlertFixture(page, screenshot);
    });
    test('header, subheader, message', async () => {
      await alertFixture.open('#basic');
      await alertFixture.screenshot('basic');
    });

    test('long message', async () => {
      await alertFixture.open('#longMessage');
      await alertFixture.screenshot('longMessage');
    });

    test('no message', async () => {
      await alertFixture.open('#noMessage');
      await alertFixture.screenshot('noMessage');
    });

    test('two buttons', async () => {
      await alertFixture.open('#confirm');
      await alertFixture.screenshot('confirm');
    });

    test('form prompt', async () => {
      await alertFixture.open('#prompt');
      await alertFixture.screenshot('prompt');
    });

    test('radios', async () => {
      await alertFixture.open('#radio');
      await alertFixture.screenshot('radio');
    });

    test('checkboxes', async () => {
      await alertFixture.open('#checkbox');
      await alertFixture.screenshot('checkbox');
    });
  });
});

/**
 * The right-border-between-buttons styling only exists in iOS mode (see
 * alert.ios.scss). MD mode has no border to clear, so this is iOS only.
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('alert: button group wrap'), () => {
    test('two buttons that wrap should switch to vertical layout', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7244',
      });

      await page.goto('/src/components/alert/test/basic', config);
      const alertFixture = new AlertFixture(page);
      await alertFixture.open('#confirmLongText');

      const buttonGroup = page.locator('ion-alert .alert-button-group');
      await expect(buttonGroup).toHaveClass(/alert-button-group-vertical/);
    });
  });
});

/**
 * This behavior does not vary across directions.
 */
configs({ directions: ['ltr'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('alert: stacked button order'), () => {
    const openAlert = async (page: E2EPage, buttons: unknown[]) => {
      await page.setContent(
        `
          <ion-alert header="Alert"></ion-alert>

          <script>
            const alert = document.querySelector('ion-alert');
            alert.buttons = ${JSON.stringify(buttons)};
          </script>
        `,
        config
      );

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('ion-alert').evaluate((el: HTMLIonAlertElement) => el.present());
      await ionAlertDidPresent.next();
    };

    /**
     * Returns the button labels from top to bottom, and checks
     * that the DOM order matches so tab order follows the screen.
     */
    const getStackedOrder = async (page: E2EPage) => {
      const buttons = page.locator('ion-alert .alert-button');
      const domOrder = await buttons.allTextContents();
      const tops = await buttons.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      return domOrder;
    };

    test('should render the cancel button last when two buttons wrap', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/26367',
      });

      await openAlert(page, [{ text: 'Cancel Cancel Cancel Cancel', role: 'cancel' }, { text: 'Confirm' }]);

      await expect(page.locator('ion-alert .alert-button-group')).toHaveClass(/alert-button-group-vertical/);
      expect(await getStackedOrder(page)).toEqual(['Confirm', 'Cancel Cancel Cancel Cancel']);
      await expect(page.locator('ion-alert .alert-wrapper')).toHaveScreenshot(screenshot('alert-stacked-cancel-last'));
    });

    test('should render the cancel button last when there are more than two buttons', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/26367',
      });

      await openAlert(page, [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Regular' },
        { text: 'Delete', role: 'destructive' },
      ]);

      expect(await getStackedOrder(page)).toEqual(['Regular', 'Delete', 'Cancel']);
    });

    test('should keep focus on the same button when the buttons start to wrap', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/26367',
      });

      await openAlert(page, [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive' },
      ]);

      const buttonGroup = page.locator('ion-alert .alert-button-group');
      await expect(buttonGroup).not.toHaveClass(/alert-button-group-vertical/);

      await page.locator('ion-alert .alert-button').first().focus();

      // Larger text makes the buttons wrap, like zooming in does
      await page.evaluate(() => (document.documentElement.style.fontSize = '36px'));
      await expect(buttonGroup).toHaveClass(/alert-button-group-vertical/);

      await expect(page.locator('ion-alert .alert-button:focus')).toHaveText('Cancel');
    });

    test('should keep the given order when two buttons do not wrap', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/26367',
      });

      await openAlert(page, [{ text: 'Cancel', role: 'cancel' }, { text: 'OK' }]);

      await expect(page.locator('ion-alert .alert-button-group')).not.toHaveClass(/alert-button-group-vertical/);
      expect(await page.locator('ion-alert .alert-button').allTextContents()).toEqual(['Cancel', 'OK']);
    });
  });
});

configs({ palettes: ['light', 'dark'] }).forEach(({ config, screenshot, title }) => {
  test.describe(title('should not have visual regressions'), () => {
    test('more than two buttons', async ({ page }) => {
      await page.setContent(
        `
        <ion-alert
          header="Alert"
          sub-header="Subtitle"
          message="This is an alert message."
          is-open="true"
        ></ion-alert>

        <script>
          const alert = document.querySelector('ion-alert');
          alert.buttons = [
            'Open Modal',
            {
              text: 'Delete',
              id: 'delete-button',
              role: 'destructive',
            },
            'Cancel'
          ];
        </script>
      `,
        config
      );

      const alert = page.locator('ion-alert');

      await expect(alert).toHaveScreenshot(screenshot(`alert-multipleButtons`));
    });
  });
});

class AlertFixture {
  readonly page: E2EPage;
  readonly screenshotFn?: (file: string) => string;

  private alert!: Locator;

  constructor(page: E2EPage, screenshot?: (file: string) => string) {
    this.page = page;
    this.screenshotFn = screenshot;
  }

  async open(selector: string) {
    const ionAlertDidPresent = await this.page.spyOnEvent('ionAlertDidPresent');
    await this.page.locator(selector).click();
    await ionAlertDidPresent.next();
    this.alert = this.page.locator('ion-alert');
    await expect(this.alert).toBeVisible();

    // Move mouse to the top-left corner of the page to avoid hover
    // styles on buttons when taking screenshots
    await this.page.mouse.move(0, 0);

    return this.alert;
  }

  async dismiss() {
    const ionAlertDidDismiss = await this.page.spyOnEvent('ionAlertDidDismiss');
    await this.alert.evaluate((el: HTMLIonAlertElement) => el.dismiss());
    await ionAlertDidDismiss.next();
    await expect(this.alert).not.toBeVisible();
  }

  async screenshot(modifier: string) {
    const { screenshotFn } = this;

    if (!screenshotFn) {
      throw new Error(
        'A screenshot function is required to take a screenshot. Pass one in when creating ActionSheetFixture.'
      );
    }

    await expect(this.alert).toHaveScreenshot(screenshotFn(`alert-${modifier}`));
  }
}

/**
 * The button gesture only exists in iOS mode, so these run there.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('alert: moved while presented'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/alert/test/basic', config);
    });

    test('should keep the app root locked', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31389',
      });

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');

      await page.click('#basic');
      await ionAlertDidPresent.next();

      await expect(page.locator('body')).toHaveClass(/backdrop-no-scroll/);

      await detachAndReattach(page.locator('ion-alert'));

      await expect(page.locator('body')).toHaveClass(/backdrop-no-scroll/);
    });

    test('should keep activating buttons on press', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31389',
      });

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');

      await page.click('#multipleButtons');
      await ionAlertDidPresent.next();

      await detachAndReattach(page.locator('ion-alert'));

      const button = page.locator('ion-alert .alert-button').first();
      const box = (await button.boundingBox())!;

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();

      await expect(button).toHaveClass(/ion-activated/);

      await page.mouse.up();
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('alert: focus on present'), () => {
    const presentAlert = async (page: E2EPage, inputs: unknown[]) => {
      await page.setContent(
        `
          <ion-alert header="Alert"></ion-alert>

          <script>
            const alert = document.querySelector('ion-alert');
            alert.inputs = ${JSON.stringify(inputs)};
            alert.buttons = ['Cancel', 'OK'];
          </script>
        `,
        config
      );

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('ion-alert').evaluate((el: HTMLIonAlertElement) => el.present());
      await ionAlertDidPresent.next();
    };

    test('should focus the first enabled text input', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/16941',
      });

      await presentAlert(page, [
        { placeholder: 'Disabled', disabled: true },
        { placeholder: 'Name' },
        { placeholder: 'Password', type: 'password' },
      ]);

      await expect(page.locator('ion-alert .alert-input').nth(1)).toBeFocused();
    });

    test('should focus the wrapper when the inputs are radios', async ({ page }) => {
      await presentAlert(page, [
        { type: 'radio', label: 'Red', value: 'red' },
        { type: 'radio', label: 'Blue', value: 'blue' },
      ]);

      await expect(page.locator('ion-alert .alert-wrapper')).toBeFocused();
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('alert: cancel buttons'), () => {
    test.beforeEach(async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/23037',
      });

      await page.setContent(
        `
          <ion-alert header="Discard changes?"></ion-alert>

          <script>
            window.handlerCalls = [];
            const alert = document.querySelector('ion-alert');
            alert.buttons = [
              { text: 'Keep editing', role: 'cancel', handler: () => window.handlerCalls.push('first') },
              { text: 'Close', role: 'cancel', handler: () => window.handlerCalls.push('second') },
            ];
          </script>
        `,
        config
      );

      const ionAlertDidPresent = await page.spyOnEvent('ionAlertDidPresent');
      await page.locator('ion-alert').evaluate((el: HTMLIonAlertElement) => el.present());
      await ionAlertDidPresent.next();
    });

    test('should run the handler of the pressed cancel button', async ({ page }) => {
      const ionAlertDidDismiss = await page.spyOnEvent('ionAlertDidDismiss');

      await page.locator('ion-alert .alert-button').nth(1).click();
      await ionAlertDidDismiss.next();

      expect(await page.evaluate(() => (window as any).handlerCalls)).toEqual(['second']);
    });

    test('should run the first cancel handler when the backdrop is tapped', async ({ page }) => {
      const ionAlertDidDismiss = await page.spyOnEvent('ionAlertDidDismiss');

      await page.mouse.click(5, 5);
      await ionAlertDidDismiss.next();

      expect(await page.evaluate(() => (window as any).handlerCalls)).toEqual(['first']);
    });
  });
});
