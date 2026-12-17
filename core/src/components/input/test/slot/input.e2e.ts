import type { Locator } from '@playwright/test';
import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ title, screenshot, config }) => {
  test.describe(title('input: slot'), () => {
    test('should not have visual regressions with a start-positioned label', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="start" label="Weight" clear-input="true">
            <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="Show/hide password">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
            <ion-button slot="end">
              <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot(`input-slot-label-start`));
    });

    test('should not have visual regressions with a start-positioned label when value is present', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="start" value="100" label="Weight" clear-input="true">
            <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="Show/hide password">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
            <ion-button slot="end">
              <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot(`input-slot-label-start-value`));
    });

    test('should not have visual regressions with a floating label', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" label="Weight" clear-input="true">
            <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="Show/hide password">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
            <ion-button slot="end">
              <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot(`input-slot-label-floating`));
    });

    test('should not have visual regressions with a floating label when value is present', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" value="100" label="Weight" clear-input="true">
            <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
            <ion-button slot="end" aria-label="Show/hide password">
              <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-button>
            <ion-button slot="end">
              <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot(`input-slot-label-floating-value`));
    });
  });
});

/**
 * The ionic theme renders the outline fill differently, so it gets its own
 * visual coverage.
 */
configs({ modes: ['ionic-md'] }).forEach(({ title, config, screenshot }) => {
  test.describe(title('input: slot'), () => {
    test('should not have visual regressions with a stacked label and outline fill', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="stacked" fill="outline" value="hi@ionic.io" label="Email">
            <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
            <ion-icon slot="end" name="lock-closed" aria-hidden="true"></ion-icon>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      await expect(input).toHaveScreenshot(screenshot(`input-slots-label-stacked-fill-outline`));
    });
  });
});

/**
 * The solid and outline fills are only supported by `md` mode.
 */
configs({ modes: ['md'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('input: slot'), () => {
    ['solid', 'outline'].forEach((fill) => {
      test.describe(`fill: ${fill}`, () => {
        test('should not have visual regressions with a start-positioned label', async ({ page }) => {
          await page.setContent(
            `
              <!-- Apply container styles to capture the entire input -->
              <style>
                .container {
                  padding: 8px;
                }
              </style>

              <div class="container">
                <ion-input label-placement="start" fill="${fill}" label="Weight" clear-input="true">
                  <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
                  <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
                  <ion-button slot="end" aria-label="Show/hide password">
                    <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
                  </ion-button>
                  <ion-button slot="end">
                    <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
                  </ion-button>
                </ion-input>
              </div>
            `,
            config
          );

          const container = page.locator('.container');
          await expect(container).toHaveScreenshot(screenshot(`input-slot-fill-${fill}-label-start`));
        });

        test('should not have visual regressions with a start-positioned label when value is present', async ({
          page,
        }) => {
          await page.setContent(
            `
              <!-- Apply container styles to capture the entire input -->
              <style>
                .container {
                  padding: 8px;
                }
              </style>

              <div class="container">
                <ion-input label-placement="start" fill="${fill}" value="100" label="Weight" clear-input="true">
                  <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
                  <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
                  <ion-button slot="end" aria-label="Show/hide password">
                    <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
                  </ion-button>
                  <ion-button slot="end">
                    <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
                  </ion-button>
                </ion-input>
              </div>
            `,
            config
          );

          const container = page.locator('.container');
          await expect(container).toHaveScreenshot(screenshot(`input-slot-fill-${fill}-label-start-value`));
        });

        test('should not have visual regressions with a floating label', async ({ page }) => {
          await page.setContent(
            `
              <!-- Apply container styles to capture the entire input -->
              <style>
                .container {
                  padding: 8px;
                }
              </style>

              <div class="container">
                <ion-input label-placement="floating" fill="${fill}" label="Weight" clear-input="true">
                  <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
                  <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
                  <ion-button slot="end" aria-label="Show/hide password">
                    <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
                  </ion-button>
                  <ion-button slot="end">
                    <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
                  </ion-button>
                </ion-input>
              </div>
            `,
            config
          );

          const container = page.locator('.container');
          await expect(container).toHaveScreenshot(screenshot(`input-slot-fill-${fill}-label-floating`));
        });

        test('should not have visual regressions with a floating label when value is present', async ({ page }) => {
          await page.setContent(
            `
              <!-- Apply container styles to capture the entire input -->
              <style>
                .container {
                  padding: 8px;
                }
              </style>

              <div class="container">
                <ion-input label-placement="floating" fill="${fill}" value="100" label="Weight" clear-input="true">
                  <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
                  <ion-icon slot="start" name="heart" aria-hidden="true"></ion-icon>
                  <ion-button slot="end" aria-label="Show/hide password">
                    <ion-icon slot="icon-only" name="lock-closed" aria-hidden="true"></ion-icon>
                  </ion-button>
                  <ion-button slot="end">
                    <ion-icon slot="icon-only" name="trash" aria-hidden="true"></ion-icon>
                  </ion-button>
                </ion-input>
              </div>
            `,
            config
          );

          const container = page.locator('.container');
          await expect(container).toHaveScreenshot(screenshot(`input-slot-fill-${fill}-label-floating-value`));
        });
      });
    });
  });
});

/**
 * The outline fill is only supported by `md` mode.
 * The overflow behavior is the same regardless of direction.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('input: slot: overflow'), () => {
    /**
     * Wide enough that the label cannot fit beside it, and given a
     * background so that a slot pushed outside of the border is visible
     * in the screenshot.
     */
    const startSlot = `<div slot="start" style="width: 150px; height: 10px; background: lightpink"></div>`;
    const endSlot = `<div slot="end" style="width: 150px; height: 10px; background: lightblue"></div>`;

    const setContent = async (page: E2EPage, props: string, slot: string) => {
      await page.setContent(
        `
          <!-- Apply container styles to capture the entire input -->
          <style>
            .container {
              padding: 8px;
            }
          </style>

          <div class="container">
            <ion-input
              fill="outline"
              label="Email Address"
              style="width: 260px"
              ${props}
            >
              ${slot}
            </ion-input>
          </div>
        `,
        config
      );
    };

    (
      [
        ['start', startSlot],
        ['end', endSlot],
      ] as const
    ).forEach(([slotName, slot]) => {
      test(`should not have visual regressions with a start-positioned label and a wide ${slotName} slot`, async ({
        page,
      }) => {
        await setContent(page, 'label-placement="start"', slot);

        const container = page.locator('.container');
        await expect(container).toHaveScreenshot(screenshot(`input-slot-overflow-label-start-${slotName}-slot`));
      });

      test(`should not have visual regressions with a floating label and a wide ${slotName} slot`, async ({ page }) => {
        await setContent(page, 'label-placement="floating"', slot);

        const container = page.locator('.container');
        await expect(container).toHaveScreenshot(screenshot(`input-slot-overflow-label-floating-${slotName}-slot`));
      });

      /**
       * Once the label floats it moves into the notch, where it is sized
       * against the wrapper instead of the space left by the slots.
       */
      test(`should not have visual regressions with a raised floating label and a wide ${slotName} slot`, async ({
        page,
      }) => {
        await setContent(page, 'label-placement="floating" value="100"', slot);

        const container = page.locator('.container');
        await expect(container).toHaveScreenshot(
          screenshot(`input-slot-overflow-label-floating-value-${slotName}-slot`)
        );
      });

      /**
       * The label and the input compete for whatever space the slot leaves
       * behind. The input has to keep some of it so that the user can still
       * see the value they are entering.
       */
      test(`should not have visual regressions with a start-positioned label, a value and a wide ${slotName} slot`, async ({
        page,
      }) => {
        await setContent(page, 'label-placement="start" value="100"', slot);

        const container = page.locator('.container');
        await expect(container).toHaveScreenshot(screenshot(`input-slot-overflow-label-start-value-${slotName}-slot`));
      });

      test(`should keep two characters of the value visible with a start-positioned label and a wide ${slotName} slot`, async ({
        page,
      }) => {
        await setContent(page, 'label-placement="start" value="100"', slot);

        const nativeInput = page.locator('ion-input input');

        /**
         * The width of two characters in the input's own font, which is what
         * `$form-control-min-width` reserves for the value.
         */
        const twoCharacterWidth = await nativeInput.evaluate((el) => {
          const probe = document.createElement('span');
          probe.style.cssText = `position: absolute; visibility: hidden; white-space: pre; font: ${
            getComputedStyle(el).font
          }`;
          probe.textContent = '00';
          document.body.append(probe);
          const { width } = probe.getBoundingClientRect();
          probe.remove();
          return width;
        });
        const box = await nativeInput.boundingBox();

        expect(box!.width).toBeGreaterThanOrEqual(twoCharacterWidth);
      });
    });

    /**
     * The label truncates beside the wide slot and has room for its full
     * text once it floats into the notch. It must not reveal that full text
     * while it is still at its resting size, or it overflows the input
     * partway through the transition.
     */
    test('should keep the label inside the input while it floats above a wide end slot', async ({ page }) => {
      /**
       * The label is longer than the input, so revealing all of it at its
       * resting size pushes it past the border, not only over the slot.
       */
      await page.setContent(
        `
          <ion-input
            fill="outline"
            label="Enter the email address associated with your account"
            label-placement="floating"
            style="width: 260px"
          >
            ${endSlot}
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');

      /**
       * The first measurement of the start container disables the label
       * transition for a frame. Wait for it to finish so the label is not
       * floated while its transitions are turned off.
       */
      await expect(input).toHaveAttribute('style', /--internal-start-container-adjustment/);
      await expect(input).not.toHaveClass(/skip-label-transition/);

      /**
       * Pauses the label's transitions and steps through them so every
       * point of the animation is checked regardless of frame timing.
       */
      const overflow = await input.evaluate(async (el: HTMLIonInputElement) => {
        const label = el.shadowRoot!.querySelector('.label-text-wrapper')!;
        const wrapper = el.shadowRoot!.querySelector('.input-wrapper')!;
        const maxRight = wrapper.getBoundingClientRect().right - parseFloat(getComputedStyle(wrapper).paddingRight);

        /**
         * The class that starts the transitions is added on the next render.
         * A mutation observer runs right after that render, before the next
         * frame, so the transitions are caught at their start. Waiting for a
         * frame or using `page.waitForChanges()` can let the 150ms transitions
         * finish on a slow machine, at which point the browser discards them
         * and there is nothing to step through.
         */
        await new Promise<void>((resolve) => {
          const observer = new MutationObserver(() => {
            if (el.classList.contains('label-floating')) {
              observer.disconnect();
              resolve();
            }
          });
          observer.observe(el, { attributeFilter: ['class'] });

          el.value = '100';
        });

        // Without this a label that already finished floating would pass
        const transitions = label.getAnimations();
        if (transitions.length === 0) {
          throw new Error('The label did not transition');
        }
        transitions.forEach((transition) => transition.pause());

        // Step through the 150ms label transition in 15ms increments
        const overflows = Array.from({ length: 11 }, (_, step) => {
          transitions.forEach((transition) => (transition.currentTime = step * 15));
          return label.getBoundingClientRect().right - maxRight;
        });

        return Math.max(...overflows);
      });

      expect(overflow).toBeLessThanOrEqual(1);
    });
  });
});

/**
 * The outline fill is only supported by `md` mode.
 */
configs({ modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('input: slot: start container adjustment'), () => {
    /**
     * The label is shifted back over the outline notch by the start
     * container width, so the offset is negative in LTR and positive in RTL.
     */
    const sign = config.direction === 'rtl' ? '' : '-';

    /**
     * Returns the value of the --internal-start-container-adjustment
     * CSS property as a CSS length string (e.g. `-48px`).
     */
    const getCssAdjustmentValue = (input: Locator) =>
      input.evaluate((el: HTMLIonInputElement) =>
        window.getComputedStyle(el).getPropertyValue('--internal-start-container-adjustment')
      );

    /**
     * Gets the width of the `.input-start` container, mirroring the
     * rounding the controller applies so that fractional widths do
     * not produce a mismatch.
     */
    const getStartWidth = (input: Locator) =>
      input
        .locator('.input-start')
        .evaluate((el: HTMLElement) => Math.round(el.getBoundingClientRect().width * 10) / 10);

    test('should match the measured start container width', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" fill="outline" label="Weight">
            <div slot="start" style="width: 32px; height: 40px;"></div>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const startWidth = await getStartWidth(input);

      /**
       * The stylesheet declares the property as 0px, so a zero-width container
       * could cause the CSS assertion below to pass even if the measurement
       * never ran.
       */
      expect(startWidth).toBeGreaterThan(0);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${startWidth}px`);
    });

    test('should measure when the fill resolves after the component connects', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" label="Weight">
            <div slot="start" style="width: 32px; height: 40px;"></div>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');

      await input.evaluate((el: HTMLIonInputElement) => {
        el.fill = 'outline';
      });

      const startWidth = await getStartWidth(input);
      expect(startWidth).toBeGreaterThan(0);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${startWidth}px`);
    });

    test('should observe the start slot when the fill resolves after the component connects', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" label="Weight">
            <div id="start-slot" slot="start" style="width: 32px; height: 40px;"></div>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');

      await input.evaluate((el: HTMLIonInputElement) => {
        el.fill = 'outline';
      });

      const initialWidth = await getStartWidth(input);
      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${initialWidth}px`);

      await page.evaluate(() => {
        const slot = document.getElementById('start-slot')!;
        slot.style.width = '64px';
      });

      const updatedWidth = await getStartWidth(input);
      expect(updatedWidth).toBe(initialWidth + 32);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${updatedWidth}px`);
    });

    test('should clear the adjustment when the fill stops being outline', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" fill="outline" label="Weight">
            <div slot="start" style="width: 32px; height: 40px;"></div>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const startWidth = await getStartWidth(input);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${startWidth}px`);

      await input.evaluate((el: HTMLIonInputElement) => {
        el.fill = 'solid';
      });

      await expect.poll(() => getCssAdjustmentValue(input)).toBe('');
    });

    test('should update when the start slot width changes', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" fill="outline" label="Weight">
            <div id="start-slot" slot="start" style="width: 32px; height: 40px;"></div>
          </ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');
      const initialWidth = await getStartWidth(input);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${initialWidth}px`);

      // Change the width of the start slot
      await page.evaluate(() => {
        const slot = document.getElementById('start-slot')!;
        slot.style.width = '64px';
      });

      const updatedWidth = await getStartWidth(input);
      expect(updatedWidth).toBe(initialWidth + 32);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${updatedWidth}px`);
    });

    test('should update when a start slot is added dynamically', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label-placement="floating" fill="outline" value="100" label="Weight"></ion-input>
        `,
        config
      );

      const input = page.locator('ion-input');

      // Nothing is slotted yet, so there is no width to offset the label by
      await expect.poll(() => getCssAdjustmentValue(input)).toBe('0px');

      // Dynamically add a start slot with content
      await page.evaluate(() => {
        const inputEl = document.querySelector('ion-input')!;
        const startSlot = document.createElement('div');
        startSlot.setAttribute('slot', 'start');
        startSlot.style.width = '32px';
        startSlot.style.height = '40px';
        inputEl.appendChild(startSlot);
      });

      /**
       * Wait for the skip-label-transition class to be removed to verify
       * the label animation is no longer disabled.
       */
      await page.waitForFunction(
        () => {
          const el = document.querySelector('ion-input');
          return !el?.classList.contains('skip-label-transition');
        },
        { timeout: 2000 }
      );

      const startWidth = await getStartWidth(input);

      /**
       * The stylesheet declares the property as 0px, so a zero-width container
       * could cause the CSS assertion below to pass even if the measurement
       * never ran.
       */
      expect(startWidth).toBeGreaterThan(0);

      await expect.poll(() => getCssAdjustmentValue(input)).toBe(`${sign}${startWidth}px`);
    });
  });
});

/**
 * Functional checks do not vary by mode or direction.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: slot: label floating'), () => {
    test.describe('label-placement: floating', () => {
      test('should not raise floating label when unfocused with no value and no slots', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" label="Weight"></ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).not.toHaveClass(/label-floating/);
      });

      test('should not raise floating label when unfocused with no value and only a start slot', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" label="Weight">
              <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).not.toHaveClass(/label-floating/);
      });

      test('should not raise floating label when unfocused with no value and only an end slot', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" label="Weight">
              <ion-icon slot="end" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).not.toHaveClass(/label-floating/);
      });

      test('should raise floating label when value is present', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" value="100" label="Weight"></ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).toHaveClass(/label-floating/);
      });

      test('should raise floating label when value and start slot are present', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" value="100" label="Weight">
              <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).toHaveClass(/label-floating/);
      });

      test('should raise floating label when value and end slot are present', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" value="100" label="Weight">
              <ion-icon slot="end" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).toHaveClass(/label-floating/);
      });

      test('should raise floating label when focused with no value', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="floating" label="Weight">
              <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        const nativeInput = page.locator('input');

        // Label should not float by default
        await expect(input).not.toHaveClass(/label-floating/);

        // Focus the input and check that label is now floating
        await nativeInput.focus();
        await expect(input).toHaveClass(/label-floating/);
      });
    });

    test.describe('label-placement: stacked', () => {
      test('should always have floating label regardless of value or focus', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="stacked" label="Weight"></ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        const nativeInput = page.locator('input');

        // Stacked label should always float, even when empty and unfocused
        await expect(input).toHaveClass(/label-floating/);

        // Focus shouldn't change it (still floats)
        await nativeInput.focus();
        await expect(input).toHaveClass(/label-floating/);

        // Blur shouldn't change it (still floats)
        await nativeInput.blur();
        await expect(input).toHaveClass(/label-floating/);
      });

      test('should always have floating label with start slot', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="stacked" label="Weight">
              <ion-icon slot="start" name="barbell" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).toHaveClass(/label-floating/);
      });

      test('should always have floating label with end slot', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label-placement="stacked" label="Weight">
              <ion-icon slot="end" name="lock-closed" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');
        await expect(input).toHaveClass(/label-floating/);
      });
    });
  });
});

/**
 * This behavior does not vary across modes/directions
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('input: slot: dynamic content'), () => {
    /**
     * Frameworks such as React insert and remove slotted children relative to
     * their siblings when they render conditionally. The start and end content
     * is toggled the same way here to verify it is projected each time.
     */
    test('should project start and end content that is repeatedly added and removed', async ({ page }) => {
      await page.setContent(
        `
          <ion-input label="Email">
            <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
            <ion-icon slot="end" name="eye" aria-hidden="true"></ion-icon>
          </ion-input>
        `,
        config
      );

      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      const input = page.locator('ion-input');

      for (let i = 0; i < 3; i++) {
        await input.evaluate((el: HTMLIonInputElement) => {
          el.querySelectorAll('[slot="start"], [slot="end"]').forEach((slotted) => slotted.remove());
        });

        await expect(input.locator('[slot="start"], [slot="end"]')).toHaveCount(0);

        await input.evaluate((el: HTMLIonInputElement) => {
          const start = document.createElement('div');
          start.slot = 'start';
          start.textContent = 'Start';

          const end = document.createElement('div');
          end.slot = 'end';
          end.textContent = 'End';

          el.insertBefore(start, el.firstChild);
          el.appendChild(end);
        });

        await expect(input.locator('[slot="start"]')).toBeVisible();
        await expect(input.locator('[slot="end"]')).toBeVisible();
      }

      const assignedSlots = await input.evaluate((el: HTMLIonInputElement) => {
        const start = el.querySelector('[slot="start"]')!;
        const end = el.querySelector('[slot="end"]')!;

        return [start.assignedSlot?.name, end.assignedSlot?.name];
      });

      expect(assignedSlots).toEqual(['start', 'end']);
      await expect(input.locator('input')).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
});

/**
 * This behavior does not vary across directions. The md and ionic themes
 * space the slotted content with their own values.
 */
(
  [
    { mode: 'md', margin: '16px' },
    { mode: 'ionic-md', margin: '8px' },
  ] as const
).forEach(({ mode, margin }) => {
  configs({ modes: [mode], directions: ['ltr'] }).forEach(({ title, config }) => {
    test.describe(title('input: slot: spacing'), () => {
      test('should space start and end content when both slots use the same tag', async ({ page }) => {
        await page.setContent(
          `
            <ion-input label="Email">
              <ion-icon slot="start" name="lock-closed" aria-hidden="true"></ion-icon>
              <ion-icon slot="end" name="eye" aria-hidden="true"></ion-icon>
            </ion-input>
          `,
          config
        );

        const input = page.locator('ion-input');

        await expect(input.locator('[slot="start"]')).toHaveCSS('margin-right', margin);
        await expect(input.locator('[slot="end"]')).toHaveCSS('margin-left', margin);
      });
    });
  });
});
