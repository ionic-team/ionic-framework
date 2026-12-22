import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ title, screenshot, config }) => {
  test.describe(title('input: basic'), () => {
    test.describe('input with overflow', () => {
      test('should not have visual regressions', async ({ page }) => {
        await page.setContent(
          `
          <ion-input aria-label="Long Input" value="reallylonglonglonginputtoseetheedgesreallylonglonglonginputtoseetheedges"></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        // Validates the display of an input where text extends off the edge of the component.
        await expect(input).toHaveScreenshot(screenshot(`input-with-text-overflow`));
      });
    });
    test.describe('input with placeholder', () => {
      test('should not have visual regressions', async ({ page }) => {
        await page.setContent(
          `
          <ion-input aria-label="Input with Placeholder" placeholder="Placeholder"></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        // Validates the display of an input with a placeholder.
        await expect(input).toHaveScreenshot(screenshot(`input-with-placeholder`));
      });
    });
    test.describe('input with clear button', () => {
      test('should not have visual regressions with default label', async ({ page }) => {
        await page.setContent(
          `
          <ion-input
            label="Label"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        // Validates the display of an input with a clear button.
        await expect(input).toHaveScreenshot(screenshot(`input-with-clear-button`));
      });
      test('should not have visual regressions with stacked label', async ({ page }) => {
        await page.setContent(
          `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        // Validates the display of an input with a clear button.
        await expect(input).toHaveScreenshot(screenshot(`input-with-clear-button-stacked`));
      });
    });
    test.describe('input click behaviors', () => {
      test('should not have visual regressions when user double clicks', async ({ page }) => {
        await page.setContent(
          `
          <ion-input
            label="Label"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        const nativeInput = input.locator('input');
        await nativeInput.dblclick();
        // Validates the display of an input with a clear button.
        await expect(input).toHaveScreenshot(screenshot(`input-dbclick`));
      });
      test('should not have visual regressions with stacked label when user double clicks', async ({ page }) => {
        await page.setContent(
          `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
          config
        );
        const input = page.locator('ion-input');
        const nativeInput = input.locator('input');
        await nativeInput.dblclick();
        // Validates the display of an input with a clear button.
        await expect(input).toHaveScreenshot(screenshot(`input-dbclick-stacked`));
      });
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('input: clear button'), () => {
    test('should clear the input when pressed', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="my label" value="abc" clear-input="true"></ion-input>
      `,
        config
      );

      const input = page.locator('ion-input');
      const clearButton = input.locator('.input-clear-icon');

      await expect(input).toHaveJSProperty('value', 'abc');

      await clearButton.click();
      await page.waitForChanges();

      await expect(input).toHaveJSProperty('value', '');
    });
    /**
     * Note: This only tests the desktop focus behavior.
     * Mobile browsers have different restrictions around
     * focusing inputs, so these platforms should always
     * be tested when making changes to the focus behavior.
     */
    test('should keep the input focused when the clear button is pressed', async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="my label" value="abc" clear-input="true"></ion-input>
      `,
        config
      );

      const input = page.locator('ion-input');
      const nativeInput = input.locator('input');
      const clearButton = input.locator('.input-clear-icon');

      await input.click();
      await expect(nativeInput).toBeFocused();

      await clearButton.click();
      await page.waitForChanges();

      await expect(nativeInput).toBeFocused();
    });

    test('should inherit color when used in item with color property', async ({ page }) => {
      await page.setContent(
        `
        <ion-item color="primary">
          <ion-input aria-label="my label" value="Text" clear-input="true"></ion-input>
        </ion-item>
      `,
        config
      );

      const item = page.locator('ion-item');
      await expect(item).toHaveScreenshot(screenshot(`input-with-clear-button-item-color`));
    });
  });

  test.describe(title('input: click'), () => {
    test('should trigger onclick only once when clicking the label', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30165',
      });
      // Create a spy function in page context
      await page.setContent(
        `
        <ion-input
          label="Click Me"
          value="Test Value"
        ></ion-input>
      `,
        config
      );

      // Track calls to the exposed function
      const clickEvent = await page.spyOnEvent('click');
      const input = page.locator('label.input-wrapper');

      // Use position to make sure we click into the label enough to trigger
      // what would be the double click
      await input.click({
        position: {
          x: 5,
          y: 5,
        },
      });

      // Verify the click was triggered exactly once
      expect(clickEvent).toHaveReceivedEventTimes(1);

      // Verify that the event target is the input and not the item
      const event = clickEvent.events[0];
      expect((event.target as HTMLElement).tagName.toLowerCase()).toBe('ion-input');
    });

    test('should trigger onclick only once when clicking the wrapper', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30165',
      });
      // Create a spy function in page context
      await page.setContent(
        `
        <ion-input
          label="Click Me"
          value="Test Value"
          label-placement="floating"
        ></ion-input>
      `,
        config
      );

      // Track calls to the exposed function
      const clickEvent = await page.spyOnEvent('click');
      const input = page.locator('div.native-wrapper');

      // Use position to make sure we click into the label enough to trigger
      // what would be the double click
      await input.click({
        position: {
          x: 1,
          y: 1,
        },
      });

      // Verify the click was triggered exactly once
      expect(clickEvent).toHaveReceivedEventTimes(1);

      // Verify that the event target is the input and not the item
      const event = clickEvent.events[0];
      expect((event.target as HTMLElement).tagName.toLowerCase()).toBe('ion-input');
    });

    test('should trigger onclick only once when the input is itself slotted', async ({ page }) => {
      await page.setContent(
        `
        <ion-item>
          <ion-input slot="end" label="Click Me" value="Test Value"></ion-input>
        </ion-item>
      `,
        config
      );

      const clickEvent = await page.spyOnEvent('click');

      await page.locator('label.input-wrapper').click({
        position: {
          x: 5,
          y: 5,
        },
      });

      expect(clickEvent).toHaveReceivedEventTimes(1);
    });

    test('should propagate clicks from start slot button to parent', async ({ page }) => {
      await page.setContent(
        `
        <div id="parent" onclick="window.parentClicks = (window.parentClicks || 0) + 1">
          Parent Container
          <ion-input value="test@ionic.io" label="Email">
            <ion-button slot="start" onclick="window.buttonClicks = (window.buttonClicks || 0) + 1">Icon</ion-button>
          </ion-input>
        </div>
      `,
        config
      );

      const button = page.locator('ion-button[slot="start"]');
      const parent = page.locator('#parent');

      // Click the button in the start slot
      await button.click();

      // The button's own click handler should have fired
      let buttonClicks = await page.evaluate(() => (window as any).buttonClicks);
      expect(buttonClicks).toBe(1);

      // The parent's click handler should also have fired
      let parentClicks = await page.evaluate(() => (window as any).parentClicks);
      expect(parentClicks).toBe(1);

      // Click on the parent container (far right to avoid the start button)
      await parent.click({ position: { x: 250, y: 50 } });

      // Parent should have incremented
      parentClicks = await page.evaluate(() => (window as any).parentClicks);
      expect(parentClicks).toBe(2);

      // Button should NOT have incremented
      buttonClicks = await page.evaluate(() => (window as any).buttonClicks);
      expect(buttonClicks).toBe(1);
    });

    test('should propagate clicks from end slot button to parent', async ({ page }) => {
      await page.setContent(
        `
        <div id="parent" onclick="window.parentClicks = (window.parentClicks || 0) + 1">
          Parent Container
          <ion-input value="test@ionic.io" label="Email">
            <ion-button slot="end" onclick="window.buttonClicks = (window.buttonClicks || 0) + 1">Toggle</ion-button>
          </ion-input>
        </div>
      `,
        config
      );

      const button = page.locator('ion-button[slot="end"]');
      const parent = page.locator('#parent');

      // Click the button in the end slot
      await button.click();

      // The button's own click handler should have fired
      let buttonClicks = await page.evaluate(() => (window as any).buttonClicks);
      expect(buttonClicks).toBe(1);

      // The parent's click handler should also have fired
      let parentClicks = await page.evaluate(() => (window as any).parentClicks);
      expect(parentClicks).toBe(1);

      // Click on the parent container (far left to avoid the end button)
      await parent.click({ position: { x: 10, y: 50 } });

      // Parent should have incremented
      parentClicks = await page.evaluate(() => (window as any).parentClicks);
      expect(parentClicks).toBe(2);

      // Button should NOT have incremented
      buttonClicks = await page.evaluate(() => (window as any).buttonClicks);
      expect(buttonClicks).toBe(1);
    });
  });
});

/**
 * The solid and outline fills are only supported by `md` mode. These
 * are the only fills that get padding which can cause a double click.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: click'), () => {
    ['solid', 'outline'].forEach((fill) => {
      test(`should trigger onclick only once when clicking the ${fill} wrapper padding`, async ({ page }) => {
        await page.setContent(
          `
          <ion-input
            label="Click Me"
            value="Test Value"
            label-placement="floating"
            fill="${fill}"
          ></ion-input>
        `,
          config
        );

        const clickEvent = await page.spyOnEvent('click');
        const wrapper = page.locator('label.input-wrapper');

        await wrapper.click({
          position: {
            x: 5,
            y: 5,
          },
        });

        expect(clickEvent).toHaveReceivedEventTimes(1);

        const event = clickEvent.events[0];
        expect((event.target as HTMLElement).tagName.toLowerCase()).toBe('ion-input');
      });
    });
  });
});

configs({ modes: ['ionic-md'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('input: clear button in ionic theme, visual checks'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.setContent(
        `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await input.evaluate((el: HTMLIonInputElement) => el.setFocus());
      await page.waitForChanges();

      await expect(input).toHaveScreenshot(screenshot(`input-with-clear-button`));
    });

    test('should not have visual regressions when clear button is focused', async ({ page, pageUtils }) => {
      // extra padding around input ensures focus ring doesn't get cut off at screenshot edges
      await page.setContent(
        `
          <style>
            #container {
              padding: 10px;
            }
          </style>

          <div id="container">
            <ion-input
              label="Label"
              label-placement="stacked"
              clear-input="true"
              value="Text"
            ></ion-input>
          </div>
        `,
        config
      );

      const input = page.locator('ion-input');
      await input.evaluate((el: HTMLIonInputElement) => el.setFocus());
      await page.waitForChanges();

      await pageUtils.pressKeys('Tab');

      const container = page.locator('#container');
      await expect(container).toHaveScreenshot(screenshot(`input-clear-button-focused`));
    });

    test('should not have visual regressions when user double clicks', async ({ page }) => {
      await page.setContent(
        `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="Text"
          ></ion-input>
      `,
        config
      );
      const input = page.locator('ion-input');
      const nativeInput = input.locator('input');
      await nativeInput.dblclick();
      await expect(input).toHaveScreenshot(screenshot(`input-dbclick`));
    });
  });
});

configs({ modes: ['ionic-md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: clear button in ionic theme, functionality checks'), () => {
    test('should show clear button when any part of input is focused', async ({ page, pageUtils }) => {
      await page.setContent(
        `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="Text"
          ></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const clearButton = input.locator('.input-clear-icon');

      await expect(clearButton).not.toBeVisible();

      await input.evaluate((el: HTMLIonInputElement) => el.setFocus());
      await expect(clearButton).toBeVisible();

      // ensure blurring native input doesn't immediately hide clear button
      await pageUtils.pressKeys('Tab');
      await expect(clearButton).toBeFocused();
      await expect(clearButton).toBeVisible();
    });

    test('should clear the value when the input blurs between pointerdown and click', async ({ page }) => {
      await page.setContent(
        `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="abc"
          ></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const nativeInput = input.locator('input');
      const clearButton = input.locator('.input-clear-icon');

      await input.evaluate((el: HTMLIonInputElement) => el.setFocus());
      await expect(clearButton).toBeVisible();

      const box = (await clearButton.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();

      // Some browsers blur anyway, despite the `preventDefault` on `pointerdown`.
      await nativeInput.evaluate((el: HTMLInputElement) => el.blur());
      await page.waitForChanges();

      await page.mouse.up();
      await page.waitForChanges();

      await expect(input).toHaveJSProperty('value', '');
      await expect(nativeInput).toBeFocused();

      // Clearing stops the click from bubbling, so it has to end the press itself.
      await input.evaluate((el: HTMLIonInputElement) => (el.value = 'abc'));
      await page.waitForChanges();
      await expect(clearButton).toBeVisible();

      await nativeInput.evaluate((el: HTMLInputElement) => el.blur());
      await page.waitForChanges();

      await expect(clearButton).not.toBeVisible();
    });

    test('should hide the clear button when the press is abandoned', async ({ page }) => {
      await page.setContent(
        `
          <ion-input
            label="Label"
            label-placement="stacked"
            clear-input="true"
            value="abc"
          ></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const nativeInput = input.locator('input');
      const clearButton = input.locator('.input-clear-icon');

      await input.evaluate((el: HTMLIonInputElement) => el.setFocus());
      await expect(clearButton).toBeVisible();

      const box = (await clearButton.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await nativeInput.evaluate((el: HTMLInputElement) => el.blur());
      await page.waitForChanges();

      // Releasing off the button sends the click to an ancestor, not the button.
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 200);
      await page.mouse.up();
      await page.waitForChanges();

      await expect(input).toHaveJSProperty('value', 'abc');
      await expect(clearButton).not.toBeVisible();
    });
  });
});

/**
 * This behavior does not vary across directions/modes
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: slotted click'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Email">
          <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
          <ion-button slot="end" aria-label="Show password">
            <ion-icon slot="icon-only" name="eye" aria-hidden="true"></ion-icon>
          </ion-button>
          <ion-checkbox slot="end" aria-label="Remember"></ion-checkbox>
          <ion-radio slot="end" aria-label="Preferred"></ion-radio>
          <ion-toggle slot="end" aria-label="Notify"></ion-toggle>
        </ion-input>
      `,
        config
      );
    });

    test('should emit one click and focus the input when a slotted icon is clicked', async ({ page }) => {
      const clickEvent = await page.spyOnEvent('click');

      await page.locator('ion-icon[slot="start"]').click();

      expect(clickEvent).toHaveReceivedEventTimes(1);

      const event = clickEvent.events[0];
      expect((event.target as HTMLElement).tagName.toLowerCase()).toBe('ion-icon');

      await expect(page.locator('ion-input input.native-input')).toBeFocused();
    });

    test('should emit one click without focusing the input when a slotted button is clicked', async ({ page }) => {
      const clickEvent = await page.spyOnEvent('click');

      await page.locator('ion-button[slot="end"]').click();

      expect(clickEvent).toHaveReceivedEventTimes(1);

      await expect(page.locator('ion-input input.native-input')).not.toBeFocused();
    });

    /**
     * Browsers skip the label forwarding when a click lands on interactive
     * content, so activating a slotted control leaves the input alone.
     */
    ['ion-checkbox', 'ion-radio', 'ion-toggle'].forEach((tag) => {
      test(`should activate a slotted ${tag} without focusing the input`, async ({ page }) => {
        const control = page.locator(tag);

        await control.click();
        await page.waitForChanges();

        await expect(control).toHaveAttribute('aria-checked', 'true');
        await expect(page.locator('ion-input input.native-input')).not.toBeFocused();
      });
    });

    test('should emit one click when the input is clicked after slotted content', async ({ page }) => {
      /**
       * Clicking a slotted button does not produce a forwarded click for the
       * input to ignore, so the following click on the input itself must
       * still be emitted.
       */
      await page.locator('ion-button[slot="end"]').click();

      const clickEvent = await page.spyOnEvent('click');

      await page.locator('ion-input input.native-input').click();

      expect(clickEvent).toHaveReceivedEventTimes(1);
    });
  });
});

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: focus'), () => {
    test('should focus the native input when focus is called on the host', async ({ page }) => {
      await page.setContent(`<ion-input label="Email"></ion-input>`, config);

      await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => el.focus());

      await expect(page.locator('ion-input input')).toBeFocused();
    });

    /**
     * The input is placed outside of `ion-content` so scroll assist does not
     * scroll it into view, leaving only the browser's focus scrolling. The
     * body does not scroll in Ionic, so the input is placed in a scroll
     * container.
     */
    const SCROLL_CONTAINER = `
      <div id="scroller" style="height: 200px; overflow: auto">
        <div style="height: 2000px"></div>
        <ion-input label="Email"></ion-input>
      </div>
    `;

    test('should not scroll when focus is called on the host with preventScroll', async ({ page }) => {
      await page.setContent(SCROLL_CONTAINER, config);

      await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => el.focus({ preventScroll: true }));

      await expect(page.locator('ion-input input')).toBeFocused();

      // WebKit can scroll a frame after focus, so the check waits for it.
      await page.waitForChanges();

      const scrollTop = await page.locator('#scroller').evaluate((el) => el.scrollTop);
      expect(scrollTop).toBe(0);
    });

    /**
     * Makes sure the scroll container scrolls on focus, so the test above
     * fails if `preventScroll` stops reaching the native input.
     */
    test('should scroll when focus is called on the host without preventScroll', async ({ page }) => {
      await page.setContent(SCROLL_CONTAINER, config);

      await page.locator('ion-input').evaluate((el: HTMLIonInputElement) => el.focus());

      await expect(page.locator('ion-input input')).toBeFocused();

      await expect.poll(() => page.locator('#scroller').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    });

    test('should focus the input without selecting its value when the label is clicked', async ({ page, skip }) => {
      /**
       * Firefox selects the value of any input focused through a label
       * click, so the caret placement only applies to Chromium and WebKit.
       */
      skip.browser('firefox', 'Firefox selects the value on label click');

      await page.setContent(`<ion-input label="Email" value="hi@ionic.io"></ion-input>`, config);

      /**
       * The click lands on the label text area of the wrapper, where a user
       * would click to focus the input.
       */
      await page.locator('ion-input label.input-wrapper').click({ position: { x: 5, y: 5 } });

      const nativeInput = page.locator('ion-input input');
      await expect(nativeInput).toBeFocused();

      const hasSelection = await nativeInput.evaluate((el: HTMLInputElement) => el.selectionStart !== el.selectionEnd);
      expect(hasSelection).toBe(false);
    });
  });
});
