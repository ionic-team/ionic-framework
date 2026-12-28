import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('overlays: dismiss'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/utils/test/overlays', config);
    });
    test('hardware back button: should dismiss a presented overlay', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#create-and-present');

      await ionModalDidPresent.next();

      await page.click('#modal-simulate');

      await ionModalDidDismiss.next();
    });

    test('hardware back button: should dismiss the presented overlay, even though another hidden modal was added last', async ({
      page,
    }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#create-and-present');

      await ionModalDidPresent.next();

      await page.click('#modal-create');

      const modals = page.locator('ion-modal');
      await expect(await modals.count()).toEqual(2);

      await expect(await modals.nth(0)).not.toHaveClass(/overlay-hidden/);
      await expect(await modals.nth(1)).toHaveClass(/overlay-hidden/);

      await page.click('#modal-simulate');

      await ionModalDidDismiss.next();

      await expect(await modals.count()).toEqual(1);
      await expect(await modals.nth(0)).toHaveClass(/overlay-hidden/);
    });

    test('Esc: should dismiss a presented overlay', async ({ page }) => {
      const createAndPresentButton = page.locator('#create-and-present');

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await createAndPresentButton.click();

      await ionModalDidPresent.next();

      await page.keyboard.press('Escape');

      await ionModalDidDismiss.next();
    });

    test('Esc: should dismiss the presented overlay, even though another hidden modal was added last', async ({
      page,
    }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#create-and-present');

      await ionModalDidPresent.next();

      await page.click('#modal-create');

      const modals = page.locator('ion-modal');
      await expect(await modals.count()).toEqual(2);

      await expect(await modals.nth(0)).not.toHaveClass(/overlay-hidden/);
      await expect(await modals.nth(1)).toHaveClass(/overlay-hidden/);

      await page.keyboard.press('Escape');

      await ionModalDidDismiss.next();

      await expect(await modals.count()).toEqual(1);
      await expect(await modals.nth(0)).toHaveClass(/overlay-hidden/);
    });

    test('overlays: Nested: should dismiss the top overlay', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#create-nested');

      await ionModalDidPresent.next();

      await page.click('#dismiss-modal-nested-overlay');

      await ionModalDidDismiss.next();

      const modals = page.locator('ion-modal');
      expect(await modals.count()).toEqual(0);
    });
  });

  test.describe(title('overlays: focus'), () => {
    test('should not select a hidden focusable element', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <style>
          [hidden] {
            display: none;
          }
        </style>

        <ion-button id="open-modal">Show Modal</ion-button>
        <ion-modal trigger="open-modal">
          <ion-content>
            <ion-button hidden id="hidden">Hidden Button</ion-button>
            <ion-button id="visible">Visible Button</ion-button>
          </ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const presentButton = page.locator('ion-button#open-modal');
      const visibleButton = page.locator('ion-button#visible');

      await presentButton.click();
      await ionModalDidPresent.next();

      await pageUtils.pressKeys('Tab');
      await expect(visibleButton).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(visibleButton).toBeFocused();
    });

    test('should not select a disabled focusable element', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <ion-button id="open-modal">Show Modal</ion-button>
        <ion-modal trigger="open-modal">
          <ion-content>
            <ion-button disabled="true" id="disabled">Button</ion-button>
            <ion-button id="active">Active Button</ion-button>
          </ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const presentButton = page.locator('ion-button#open-modal');
      const activeButton = page.locator('ion-button#active');

      await presentButton.click();
      await ionModalDidPresent.next();

      await pageUtils.pressKeys('Tab');
      await expect(activeButton).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(activeButton).toBeFocused();
    });

    test('should select a focusable element with disabled="false"', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <ion-button id="open-modal">Show Modal</ion-button>
        <ion-modal trigger="open-modal">
          <ion-content>
            <ion-button disabled="false" id="disabled-false">Button</ion-button>
            <ion-button id="active">Active Button</ion-button>
          </ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const presentButton = page.locator('ion-button#open-modal');
      const disabledFalseButton = page.locator('ion-button#disabled-false');
      const activeButton = page.locator('ion-button#active');

      await presentButton.click();
      await ionModalDidPresent.next();

      await pageUtils.pressKeys('Tab');
      await expect(disabledFalseButton).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(activeButton).toBeFocused();

      // Loop back to beginning of overlay
      await pageUtils.pressKeys('Tab');
      await expect(disabledFalseButton).toBeFocused();
    });

    test('should tab through the start content, native input, and clear button of an input in rendered order', async ({
      page,
      pageUtils,
    }) => {
      await page.setContent(
        `
        <ion-button id="open-modal">Show Modal</ion-button>
        <ion-modal trigger="open-modal">
          <ion-content>
            <button id="before">Before</button>
            <ion-input label="Email" value="hi@ionic.io" clear-input="true">
              <button slot="start" id="start">Start</button>
            </ion-input>
            <button id="after">After</button>
          </ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      await page.locator('ion-button#open-modal').click();
      await ionModalDidPresent.next();

      const beforeButton = page.locator('#before');
      const startButton = page.locator('#start');
      const nativeInput = page.locator('ion-input input');
      const clearButton = page.locator('ion-input .input-clear-icon');
      const afterButton = page.locator('#after');

      await beforeButton.focus();

      await pageUtils.pressKeys('Tab');
      await expect(startButton).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(nativeInput).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(clearButton).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(afterButton).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');
      await expect(clearButton).toBeFocused();
    });

    test('toast should not cause focus trapping', async ({ page }) => {
      await page.goto('/src/utils/test/overlays', config);
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      await page.click('#create-and-present-toast');
      await ionToastDidPresent.next();

      const input = page.locator('#root-input input');
      await input.click();

      await expect(input).toBeFocused();
    });

    test('toast should not cause focus trapping even when opened from a focus trapping overlay', async ({ page }) => {
      await page.goto('/src/utils/test/overlays', config);

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#create-and-present');
      await ionModalDidPresent.next();

      await page.click('#modal-toast');
      await ionToastDidPresent.next();

      const modalInput = page.locator('.modal-input input');
      await modalInput.click();

      await expect(modalInput).toBeFocused();
    });

    test('focus trapping should only run on the top-most overlay', async ({ page }) => {
      await page.goto('/src/utils/test/overlays', config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#create-and-present');
      await ionModalDidPresent.next();

      const modalInputZero = page.locator('.modal-0 .modal-input input');
      await modalInputZero.click();

      await expect(modalInputZero).toBeFocused();

      await page.click('#modal-create-and-present');
      await ionModalDidPresent.next();

      const modalInputOne = page.locator('.modal-1 .modal-input input');
      await modalInputOne.click();

      await expect(modalInputOne).toBeFocused();
    });

    test('focusing toast from a shadow overlay should return focus to the last focused element', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/28261',
      });

      /**
       * Triggers for an overlay are typically buttons. However in this case,
       * buttons are not considered keyboard focusable by WebKit. Inputs are,
       * so we use an input here so we can still test on WebKit.
       */
      await page.setContent(
        `
        <ion-modal>
          <ion-content>
            <input id="show-toast">Button A</input>
            <button>Button B</button>
            <ion-toast trigger="show-toast"></ion-toast>
          </ion-content>
        </ion-modal>

        <script>
          const toast = document.querySelector('ion-toast');
          toast.buttons = ['Ok'];
        </script>
      `,
        config
      );

      const modal = page.locator('ion-modal');
      const showToastTrigger = page.locator('#show-toast');

      const toast = page.locator('ion-toast');
      const toastButton = toast.locator('button');

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      // Show overlay
      await modal.evaluate((el: HTMLIonModalElement) => el.present());

      // Click trigger to open toast
      await showToastTrigger.click();

      // Wait for toast to be presented
      await ionToastDidPresent.next();

      // Verify trigger in overlay is focused
      await expect(showToastTrigger).toBeFocused();

      // Click a button in the toast and therefore attempt to move focus
      await toastButton.click();

      // Verify trigger in overlay is still focused
      await expect(showToastTrigger).toBeFocused();
    });

    test('focusing toast from a scoped overlay should return focus to the last focused element', async ({
      page,
      skip,
    }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/28261',
      });
      skip.browser('webkit', 'WebKit does not consider buttons to be focusable');

      await page.setContent(
        `
        <ion-action-sheet></ion-action-sheet>
        <ion-toast></ion-toast>

        <script>
          const actionSheet = document.querySelector('ion-action-sheet');
          actionSheet.buttons = [
            'Other Button',
            {
              text: 'Button',
              id: 'show-toast',
              handler: () => {
                document.querySelector('ion-toast').present();
                return false;
              }
            }
          ];

          const toast = document.querySelector('ion-toast');
          toast.buttons = ['Ok'];
       </script>
       `,
        config
      );

      const actionSheet = page.locator('ion-action-sheet');
      const showToastButton = page.locator('#show-toast');

      const toast = page.locator('ion-toast');
      const toastButton = toast.locator('button');

      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      // Show overlay
      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.present());

      // Click button to open toast
      await showToastButton.click();

      // Wait for toast to be presented
      await ionToastDidPresent.next();

      // Verify button in overlay is focused
      await expect(showToastButton).toBeFocused();

      // Click a button in the toast and therefore attempt to move focus
      await toastButton.click();

      await page.pause();

      // Verify button in overlay is still focused
      await expect(showToastButton).toBeFocused();
    });
    test('should not return focus to another element if focus already manually returned', async ({
      page,
      skip,
    }, testInfo) => {
      skip.browser(
        'webkit',
        'WebKit does not consider buttons to be focusable, so this test always passes since the input is the only focusable element.'
      );
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/28849',
      });
      await page.setContent(
        `
        <button id="open-action-sheet">open</button>
        <ion-action-sheet trigger="open-action-sheet"></ion-action-sheet>
        <input id="test-input" />

        <script>
          const actionSheet = document.querySelector('ion-action-sheet');

          actionSheet.addEventListener('ionActionSheetWillDismiss', () => {
            requestAnimationFrame(() => {
              document.querySelector('#test-input').focus();
            });
          });
        </script>
      `,
        config
      );

      const ionActionSheetDidPresent = await page.spyOnEvent('ionActionSheetDidPresent');
      const actionSheet = page.locator('ion-action-sheet');
      const input = page.locator('#test-input');
      const trigger = page.locator('#open-action-sheet');

      // present action sheet
      await trigger.click();
      await ionActionSheetDidPresent.next();

      // dismiss action sheet
      await actionSheet.evaluate((el: HTMLIonActionSheetElement) => el.dismiss());

      // verify focus is in correct location
      await expect(input).toBeFocused();
    });

    // Focus the role="dialog" wrapper on present so screen readers can enter.
    test('should focus the modal wrapper on present', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7611',
      });
      await page.setContent(
        `
        <ion-modal>
          <ion-content>Modal Content</ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');
      const wrapper = page.locator('ion-modal .modal-wrapper');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await expect(wrapper).toHaveAttribute('role', 'dialog');
      await expect(wrapper).toBeFocused();
    });

    test('should focus the sheet modal wrapper on present', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7611',
      });
      await page.setContent(
        `
        <ion-modal initial-breakpoint="0.5" breakpoints="[0, 0.5, 1]">
          <ion-content>Sheet Modal Content</ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');
      const wrapper = page.locator('ion-modal .modal-wrapper');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await expect(wrapper).toHaveAttribute('role', 'dialog');
      await expect(wrapper).toBeFocused();
    });

    test('should focus the sheet modal wrapper on present when handleBehavior is cycle', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7611',
      });
      // present()'s wrapper focus must survive the cycle-handle focus redirect.
      await page.setContent(
        `
        <ion-modal initial-breakpoint="0.5" breakpoints="[0, 0.5, 1]" handle-behavior="cycle">
          <ion-content>Sheet Modal Content</ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');
      const wrapper = page.locator('ion-modal .modal-wrapper');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await expect(wrapper).toHaveAttribute('role', 'dialog');
      await expect(wrapper).toBeFocused();
    });

    test('should focus the card modal wrapper on present', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7611',
      });
      await page.setContent(
        `
        <div class="ion-page">
          <ion-content>Root Content</ion-content>
        </div>
        <ion-modal>
          <ion-content>Card Modal Content</ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');
      const wrapper = page.locator('ion-modal .modal-wrapper');

      await modal.evaluate((el: HTMLIonModalElement) => {
        el.presentingElement = document.querySelector<HTMLElement>('.ion-page')!;
        return el.present();
      });
      await ionModalDidPresent.next();

      await expect(wrapper).toHaveAttribute('role', 'dialog');
      await expect(wrapper).toBeFocused();
    });

    /*
     * The focus trap redirects focus back into the overlay when focus lands
     * outside of it. The indicator should only follow that redirect during
     * keyboard navigation.
     *
     * The button is the modal's first focusable, so it is where the trap
     * redirects focus to. It has to be something that can actually take focus,
     * or the redirect is a no-op and the tests prove nothing. `ion-app` is
     * required to apply the focused styles.
     */
    const redirectContent = `
      <ion-app>
        <ion-button id="open-modal">Show Modal</ion-button>
        <div tabindex="0">Outside Element</div>
        <ion-modal trigger="open-modal">
          <ion-content>
            <ion-button id="inside-modal">Inside Modal</ion-button>
          </ion-content>
        </ion-modal>
      </ion-app>
    `;

    test('should not show a focus indicator when focus is redirected after a pointer interaction', async ({ page }) => {
      await page.setContent(redirectContent, config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const insideButton = page.locator('ion-modal ion-button#inside-modal');

      // Opening with a click leaves the focus utility in pointer mode.
      await page.locator('ion-button#open-modal').click();
      await ionModalDidPresent.next();

      await page.locator('ion-app > div[tabindex="0"]').evaluate((el: HTMLElement) => el.focus());

      /*
       * The trap focuses the element before applying the indicator, and applies
       * it through an async method. Waiting for focus to land and flushing a
       * frame makes a missing indicator a real absence rather than an assertion
       * that ran too early.
       */
      await expect(insideButton).toBeFocused();
      await page.evaluate(() => new Promise(requestAnimationFrame));

      await expect(insideButton).not.toHaveClass(/ion-focused/);
    });

    test('should show a focus indicator when focus is redirected during keyboard navigation', async ({
      page,
      pageUtils,
    }) => {
      await page.setContent(redirectContent, config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const insideButton = page.locator('ion-modal ion-button#inside-modal');

      await page.locator('ion-button#open-modal').click();
      await ionModalDidPresent.next();

      // Shift turns keyboard mode back on without moving focus.
      await pageUtils.pressKeys('Shift');
      await page.locator('ion-app > div[tabindex="0"]').evaluate((el: HTMLElement) => el.focus());

      await expect(insideButton).toBeFocused();
      await expect(insideButton).toHaveClass(/ion-focused/);
    });

    [
      {
        tagName: 'ion-modal',
        content: `<button id="first">First</button><button id="last">Last</button>`,
      },
      {
        // Matches real popover usage; Firefox can focus a bare `.popover-content` scroller
        tagName: 'ion-popover',
        content: `<ion-content><button id="first">First</button><button id="last">Last</button></ion-content>`,
      },
    ].forEach(({ tagName, content }) => {
      test.describe(tagName, () => {
        test('should keep focus inside the overlay when tabbing past either end', async ({ page, pageUtils }) => {
          await page.setContent(
            `
            <button id="before">Before</button>
            <${tagName}>${content}</${tagName}>
          `,
            config
          );

          const overlay = page.locator(tagName);
          const firstButton = page.locator('#first');
          const lastButton = page.locator('#last');

          await overlay.evaluate((el: HTMLIonModalElement | HTMLIonPopoverElement) => el.present());
          // present() moves focus into the overlay a frame after it resolves
          await page.waitForFunction(
            (selector) => document.querySelector(selector)!.contains(document.activeElement),
            tagName
          );
          await firstButton.focus();

          /**
           * Records any element outside the overlay that receives focus.
           * The trap pulls focus back as soon as it lands outside, so
           * checking only the final focused element would miss a leak.
           */
          await page.evaluate((selector) => {
            const overlayEl = document.querySelector(selector)!;
            (window as any).focusedOutside = [];
            document.addEventListener(
              'focus',
              (ev) => {
                const target = ev.target as HTMLElement;
                if (!overlayEl.contains(target)) {
                  (window as any).focusedOutside.push(target.id || target.tagName);
                }
              },
              true
            );
          }, tagName);

          await pageUtils.pressKeys('Shift+Tab');
          await expect(lastButton).toBeFocused();

          await pageUtils.pressKeys('Tab');
          await expect(firstButton).toBeFocused();

          const focusedOutside = await page.evaluate(() => (window as any).focusedOutside);
          expect(focusedOutside).toEqual([]);
        });

        test('should let focus leave the overlay when focusTrap is false', async ({ page, pageUtils }) => {
          await page.setContent(
            `
            <button id="before">Before</button>
            <${tagName} focus-trap="false">${content}</${tagName}>
          `,
            config
          );

          const overlay = page.locator(tagName);

          await overlay.evaluate((el: HTMLIonModalElement | HTMLIonPopoverElement) => el.present());
          // present() moves focus into the overlay a frame after it resolves
          await page.waitForFunction(
            (selector) => document.querySelector(selector)!.contains(document.activeElement),
            tagName
          );

          await page.locator('#first').focus();
          await pageUtils.pressKeys('Shift+Tab');

          await expect(page.locator('#before')).toBeFocused();
        });
      });
    });

    test('should let focus leave a sheet modal below its backdropBreakpoint', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <button id="before">Before</button>
        <ion-modal handle="false" initial-breakpoint="0.3" backdrop-breakpoint="0.5">
          <button id="first">First</button><button id="last">Last</button>
        </ion-modal>
        <script>
          document.querySelector('ion-modal').breakpoints = [0.3, 0.5, 1];
        </script>
      `,
        config
      );

      const modal = page.locator('ion-modal');
      const firstButton = page.locator('#first');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      // present() moves focus into the overlay a frame after it resolves
      await page.waitForFunction(() => document.querySelector('ion-modal')!.contains(document.activeElement));
      await firstButton.focus();
      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#before')).toBeFocused();

      // The focus trap turns back on above the backdropBreakpoint
      await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(1));
      await firstButton.focus();
      await pageUtils.pressKeys('Shift+Tab');

      await expect(page.locator('#last')).toBeFocused();
    });

    test('should keep focus on the input while presenting a popover with keyboardClose false', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31199',
      });
      // Nest the input under the app root so the popover locks it, as in a real app.
      await page.setContent(
        `
        <ion-app>
          <div id="ion-view-container-root">
            <input id="test-input" />
          </div>
        </ion-app>
        <ion-popover keyboard-close="false">
          <ion-content>Popover Content</ion-content>
        </ion-popover>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const popover = page.locator('ion-popover');
      const input = page.locator('#test-input');

      await input.click();
      await expect(input).toBeFocused();

      await popover.evaluate((el: HTMLIonPopoverElement) => el.present());
      await ionPopoverDidPresent.next();

      // The input keeps focus while the popover is presented
      await expect(input).toBeFocused();
      await expect(page.locator('#ion-view-container-root')).not.toHaveAttribute('aria-hidden', 'true');

      // Typing still goes into the input
      await page.keyboard.press('a');
      await expect(input).toHaveValue('a');
    });

    test('should blur the input when presenting a popover with the default keyboardClose', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31199',
      });
      await page.setContent(
        `
        <ion-popover>
          <ion-content>Popover Content</ion-content>
        </ion-popover>
        <input id="test-input" />
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const popover = page.locator('ion-popover');
      const input = page.locator('#test-input');

      await input.click();
      await expect(input).toBeFocused();

      await popover.evaluate((el: HTMLIonPopoverElement) => el.present());
      await ionPopoverDidPresent.next();

      // The overlay takes focus, so it is removed from the input
      await expect(input).not.toBeFocused();
    });

    test('should return focus to the input when dismissing a popover with keyboardClose false', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31199',
      });
      // Nest the input under the app root so the popover locks it, as in a real app.
      await page.setContent(
        `
        <ion-app>
          <div id="ion-view-container-root">
            <input id="test-input" />
          </div>
        </ion-app>
        <ion-popover keyboard-close="false">
          <ion-content>Popover Content</ion-content>
        </ion-popover>
      `,
        config
      );

      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');
      const ionPopoverDidDismiss = await page.spyOnEvent('ionPopoverDidDismiss');
      const popover = page.locator('ion-popover');
      const input = page.locator('#test-input');

      await input.click();
      await expect(input).toBeFocused();

      await popover.evaluate((el: HTMLIonPopoverElement) => el.present());
      await ionPopoverDidPresent.next();

      await expect(input).toBeFocused();

      await popover.evaluate((el: HTMLIonPopoverElement) => el.dismiss());
      await ionPopoverDidDismiss.next();

      // Focus is restored to the input after the popover is dismissed
      await expect(input).toBeFocused();
    });

    const presentOverlay = async (page: E2EPage, tagName: 'ion-modal' | 'ion-popover') => {
      await page.locator(tagName).evaluate((el: HTMLIonModalElement | HTMLIonPopoverElement) => el.present());
      // present() moves focus into the overlay a frame after it resolves
      await page.waitForFunction(
        (tagName) => document.querySelector(tagName)!.contains(document.activeElement),
        tagName
      );
    };

    [
      { name: 'link button', content: '<ion-button href="#" id="link">Link</ion-button>' },
      { name: 'link item', content: '<ion-item href="#" id="link">Link</ion-item>' },
    ].forEach(({ name, content }) => {
      test(`should move focus into a ${name} with Tab and Shift+Tab`, async ({ page, pageUtils }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'FW-8188',
        });

        await page.setContent(
          `
          <ion-modal>
            <button id="first">First</button>
            ${content}
            <button id="last">Last</button>
          </ion-modal>
        `,
          config
        );

        await presentOverlay(page, 'ion-modal');
        await page.locator('#first').focus();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#link a')).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#last')).toBeFocused();

        await pageUtils.pressKeys('Shift+Tab');
        await expect(page.locator('#link a')).toBeFocused();
      });
    });

    test('should restore focus to a link button that opened the modal', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8188',
      });

      await page.setContent(
        `
        <ion-button href="#" id="open">Open</ion-button>
        <ion-modal>
          <button id="inside">Inside</button>
        </ion-modal>
      `,
        config
      );

      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.locator('#open a').focus();
      await presentOverlay(page, 'ion-modal');

      await page.locator('ion-modal').evaluate((el: HTMLIonModalElement) => el.dismiss());
      await ionModalDidDismiss.next();

      await expect(page.locator('#open a')).toBeFocused();
    });

    test('should restore focus to a checkbox that opened the modal', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await page.setContent(
        `
        <ion-checkbox id="open">Open</ion-checkbox>
        <ion-modal>
          <button id="inside">Inside</button>
        </ion-modal>
      `,
        config
      );

      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');
      const checkbox = page.locator('#open');

      await checkbox.focus();
      await presentOverlay(page, 'ion-modal');

      await page.locator('ion-modal').evaluate((el: HTMLIonModalElement) => el.dismiss());
      await ionModalDidDismiss.next();

      await expect(checkbox).toBeFocused();
    });

    test('should return focus to a checkbox in the modal when a toast is focused', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await page.setContent(
        `
        <ion-modal>
          <ion-checkbox id="show-toast">Show toast</ion-checkbox>
          <ion-toast trigger="show-toast"></ion-toast>
        </ion-modal>

        <script>
          document.querySelector('ion-toast').buttons = ['Ok'];
        </script>
      `,
        config
      );

      const checkbox = page.locator('#show-toast');
      const toastButton = page.locator('ion-toast button');
      const ionToastDidPresent = await page.spyOnEvent('ionToastDidPresent');

      await presentOverlay(page, 'ion-modal');

      await checkbox.click();
      await ionToastDidPresent.next();
      await expect(checkbox).toBeFocused();

      // Focusing the toast returns focus to the last focused element in the modal
      await toastButton.click();
      await expect(checkbox).toBeFocused();
    });

    test('should skip collapsed breadcrumbs and stop on the collapsed indicator', async ({
      page,
      pageUtils,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      await page.setContent(
        `
        <ion-modal>
          <button id="first">First</button>
          <ion-breadcrumbs max-items="2">
            <ion-breadcrumb href="#" id="a">A</ion-breadcrumb>
            <ion-breadcrumb href="#" id="b">B</ion-breadcrumb>
            <ion-breadcrumb href="#" id="c">C</ion-breadcrumb>
            <ion-breadcrumb href="#" id="d">D</ion-breadcrumb>
          </ion-breadcrumbs>
          <button id="last">Last</button>
        </ion-modal>
      `,
        config
      );

      await presentOverlay(page, 'ion-modal');
      await page.locator('#first').focus();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#a .breadcrumb-native')).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#b button')).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#d .breadcrumb-native')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');
      await expect(page.locator('#b button')).toBeFocused();
    });

    test('should tab through the buttons of a segment', async ({ page, pageUtils }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8228',
      });

      await page.setContent(
        `
        <ion-modal>
          <button id="first">First</button>
          <ion-segment value="a">
            <ion-segment-button value="a" id="a"><ion-label>A</ion-label></ion-segment-button>
            <ion-segment-button value="b" id="b"><ion-label>B</ion-label></ion-segment-button>
          </ion-segment>
          <button id="last">Last</button>
        </ion-modal>
      `,
        config
      );

      await presentOverlay(page, 'ion-modal');
      await page.locator('#first').focus();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#a button')).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#b button')).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#last')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');
      await expect(page.locator('#b button')).toBeFocused();
    });

    test('should skip content that is not rendered when Tab wraps', async ({ page, pageUtils }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8187',
      });

      // The collapsed accordion content and the closed inline popover are not rendered, so their buttons are skipped.
      await page.setContent(
        `
        <ion-modal>
          <button id="first">First</button>
          <ion-accordion-group>
            <ion-accordion>
              <ion-item slot="header" id="header">Header</ion-item>
              <div slot="content"><button id="collapsed">Collapsed</button></div>
            </ion-accordion>
          </ion-accordion-group>
          <ion-popover>
            <ion-content><button id="inside">Inside</button></ion-content>
          </ion-popover>
        </ion-modal>
      `,
        config
      );

      await presentOverlay(page, 'ion-modal');
      await page.locator('#header button').focus();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#first')).toBeFocused();

      await pageUtils.pressKeys('Shift+Tab');
      await expect(page.locator('#header button')).toBeFocused();
    });

    ['ion-input', 'ion-textarea'].forEach((tagName) => {
      test(`should skip slotted buttons that are not rendered in ${tagName}`, async ({ page, pageUtils }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'FW-8187',
        });

        await page.setContent(
          `
          <ion-modal>
            <button id="first">First</button>
            <${tagName} label="Field" id="field">
              <ion-button slot="start" style="display: none">Start</ion-button>
              <ion-button slot="end" style="display: none">End</ion-button>
            </${tagName}>
            <button id="last">Last</button>
          </ion-modal>
        `,
          config
        );

        const nativeField = page.locator(`#field ${tagName === 'ion-input' ? 'input' : 'textarea'}`);

        await presentOverlay(page, 'ion-modal');
        await page.locator('#first').focus();

        await pageUtils.pressKeys('Tab');
        await expect(nativeField).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#last')).toBeFocused();

        await pageUtils.pressKeys('Shift+Tab');
        await expect(nativeField).toBeFocused();

        await pageUtils.pressKeys('Shift+Tab');
        await expect(page.locator('#first')).toBeFocused();
      });
    });

    test('should keep a light DOM link that carries ion-focusable as a tab stop', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <ion-modal>
          <button id="first">First</button>
          <a href="#" class="ion-focusable" id="link">Link</a>
          <button id="last">Last</button>
        </ion-modal>
      `,
        config
      );

      await presentOverlay(page, 'ion-modal');
      await page.locator('#first').focus();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#link')).toBeFocused();

      await pageUtils.pressKeys('Tab');
      await expect(page.locator('#last')).toBeFocused();
    });

    test.describe('ion-item that cannot take focus but draws the indicator for a slotted control', () => {
      // The roving-focus filter also drops the radio item, so that case passes without the item check too.
      [
        {
          name: 'checkbox',
          content: `<ion-item><ion-checkbox>Agree</ion-checkbox></ion-item>`,
          target: 'ion-checkbox',
          issue: 'FW-8187',
        },
        {
          name: 'radio in a radio group',
          content: `<ion-radio-group value="a"><ion-item><ion-radio value="a">A</ion-radio></ion-item></ion-radio-group>`,
          target: 'ion-radio',
        },
        {
          name: 'select',
          content: `<ion-item><ion-select label="Fruit"><ion-select-option value="apple">Apple</ion-select-option></ion-select></ion-item>`,
          target: 'ion-select button',
          issue: 'FW-8187',
        },
        {
          name: 'toggle',
          content: `<ion-item><ion-toggle>Notify</ion-toggle></ion-item>`,
          target: 'ion-toggle',
          issue: 'FW-8187',
        },
      ].forEach(({ name, content, target, issue }) => {
        (['ion-modal', 'ion-popover'] as const).forEach((tagName) => {
          test(`should skip the item and reach the ${name} with Tab in ${tagName}`, async ({
            page,
            pageUtils,
          }, testInfo) => {
            if (issue) {
              testInfo.annotations.push({
                type: 'issue',
                description: issue,
              });
            }

            await page.setContent(
              `
              <${tagName}>
                <ion-content>
                  <button id="first">First</button>
                  ${content}
                  <button id="last">Last</button>
                </ion-content>
              </${tagName}>
            `,
              config
            );

            const firstButton = page.locator('#first');
            const control = page.locator(target);
            const lastButton = page.locator('#last');

            await presentOverlay(page, tagName);
            await firstButton.focus();

            await pageUtils.pressKeys('Tab');
            await expect(control).toBeFocused();

            await pageUtils.pressKeys('Tab');
            await expect(lastButton).toBeFocused();

            await pageUtils.pressKeys('Shift+Tab');
            await expect(control).toBeFocused();

            await pageUtils.pressKeys('Shift+Tab');
            await expect(firstButton).toBeFocused();
          });
        });
      });

      test('should wrap past both ends when the item is the first content', async ({ page, pageUtils }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'FW-8187',
        });

        await page.setContent(
          `
          <ion-modal>
            <ion-item><ion-checkbox>Agree</ion-checkbox></ion-item>
            <button id="last">Last</button>
          </ion-modal>
        `,
          config
        );

        const checkbox = page.locator('ion-checkbox');
        const lastButton = page.locator('#last');

        await presentOverlay(page, 'ion-modal');

        // present() focuses the modal wrapper, so the first Tab goes to the first descendant
        await pageUtils.pressKeys('Tab');
        await expect(checkbox).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(lastButton).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(checkbox).toBeFocused();

        await pageUtils.pressKeys('Shift+Tab');
        await expect(lastButton).toBeFocused();
      });

      test('should keep a clickable item and an item with a tabindex as tab stops', async ({ page, pageUtils }) => {
        await page.setContent(
          `
          <ion-modal>
            <button id="first">First</button>
            <ion-item button id="clickable">Clickable</ion-item>
            <ion-item tabindex="0" id="tabbable"><ion-checkbox>Agree</ion-checkbox></ion-item>
          </ion-modal>
        `,
          config
        );

        await presentOverlay(page, 'ion-modal');
        await page.locator('#first').focus();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#clickable button')).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#tabbable')).toBeFocused();

        await pageUtils.pressKeys('Tab');
        await expect(page.locator('#tabbable ion-checkbox')).toBeFocused();
      });
    });
  });
});
