import { expect } from '@playwright/test';
import { configs, dragElementBy, test } from '@utils/test/playwright';

configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('sheet modal: rendering'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#sheet-modal');

      await ionModalDidPresent.next();

      await expect(page).toHaveScreenshot(screenshot(`modal-sheet-present`), {
        /**
         * Animations must be enabled to capture the screenshot.
         * By default, animations are disabled with toHaveScreenshot,
         * and when capturing the screenshot will call animation.finish().
         * This will cause the modal to close and the screenshot capture
         * to be invalid.
         */
        animations: 'allow',
      });
    });
  });
});

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('sheet modal: backdrop'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);
    });

    test('should dismiss the sheet modal when clicking the active backdrop', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.click('#backdrop-active');

      await ionModalDidPresent.next();

      await page.mouse.click(50, 50);

      await ionModalDidDismiss.next();
    });

    test('should not keep the paused gesture animation on the backdrop while dismissing', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/29651',
      });

      await page.setContent(
        `
        <style>
          ion-modal {
            --height: auto;
          }
        </style>
        <ion-modal initial-breakpoint="1">
          <div style="height: 250px">Sheet content</div>
        </ion-modal>
        <script>
          const modal = document.querySelector('ion-modal');
          modal.breakpoints = [0, 1];

          modal.addEventListener('ionModalWillDismiss', () => {
            const backdrop = modal.shadowRoot.querySelector('ion-backdrop');

            // Wait a frame so the leave animation has started.
            requestAnimationFrame(() => {
              window.backdropPlayStates = backdrop.getAnimations().map((animation) => animation.playState);
            });
          });
        </script>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await page.locator('ion-modal').evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await page.mouse.click(50, 50);
      await ionModalDidDismiss.next();

      const playStates = await page.evaluate(() => (window as any).backdropPlayStates);
      expect(playStates).toContain('running');
      expect(playStates).not.toContain('paused');
    });

    test('should settle a breakpoint change that is still animating when dismissed', async ({ page }) => {
      await page.setContent(
        `
        <ion-modal initial-breakpoint="0.5">
          <ion-content>Sheet content</ion-content>
        </ion-modal>
        <script>
          const modal = document.querySelector('ion-modal');
          modal.breakpoints = [0, 0.5, 1];
        </script>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');
      const modal = page.locator('ion-modal');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await modal.evaluate((el: HTMLIonModalElement) => {
        (window as any).breakpointChange = el.setCurrentBreakpoint(1).then(() => 'settled');
        el.dismiss();
      });
      await ionModalDidDismiss.next();

      const result = await page.evaluate(() =>
        Promise.race([
          (window as any).breakpointChange,
          new Promise((resolve) => setTimeout(() => resolve('pending'), 1000)),
        ])
      );
      expect(result).toBe('settled');
    });

    test('should keep the content height while dismissing when expandToScroll is false', async ({ page }) => {
      await page.setContent(
        `
        <ion-modal initial-breakpoint="0.5">
          <ion-content>
            <div style="height: 2000px">Sheet content</div>
          </ion-content>
        </ion-modal>
        <script>
          const modal = document.querySelector('ion-modal');
          modal.breakpoints = [0, 0.5, 1];
          modal.expandToScroll = false;

          modal.addEventListener('ionModalWillDismiss', () => {
            const content = modal.querySelector('.ion-page');

            // Wait a frame so the leave animation has started.
            requestAnimationFrame(() => {
              window.leavingContentHeight = content.getBoundingClientRect().height;
            });
          });
        </script>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');
      const modal = page.locator('ion-modal');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(1));
      const contentHeight = await modal.evaluate((el: HTMLIonModalElement) => {
        return el.querySelector('.ion-page')!.getBoundingClientRect().height;
      });

      await modal.evaluate((el: HTMLIonModalElement) => el.dismiss());
      await ionModalDidDismiss.next();

      const leavingContentHeight = await page.evaluate(() => (window as any).leavingContentHeight);
      expect(leavingContentHeight).toBe(contentHeight);
    });

    test('should present another sheet modal when clicking an inactive backdrop', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('.custom-height');

      await page.click('#backdrop-inactive');
      await ionModalDidPresent.next();

      await page.click('#custom-height-modal');
      await ionModalDidPresent.next();

      await expect(modal).toBeVisible();
    });

    test('input outside sheet modal should be focusable when backdrop is inactive', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#backdrop-inactive');

      await ionModalDidPresent.next();

      const input = page.locator('#root-input').first();
      await input.click();
      await expect(input).toBeFocused();
    });
  });

  test.describe(title('sheet modal: setting the breakpoint'), () => {
    test.describe('sheet modal: invalid values', () => {
      let warnings: string[] = [];
      test.beforeEach(async ({ page }) => {
        await page.goto('/src/components/modal/test/sheet', config);

        warnings = [];

        page.on('console', (ev) => {
          if (ev.type() === 'warning') {
            warnings.push(ev.text());
          }
        });

        const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

        await page.click('#sheet-modal');
        await ionModalDidPresent.next();

        const modal = page.locator('ion-modal');
        await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(0.01));
      });

      test('it should not change the breakpoint when setting to an invalid value', async ({ page }) => {
        const modal = page.locator('ion-modal');
        const breakpoint = await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint());
        expect(breakpoint).toBe(0.25);
      });

      test('it should warn when setting an invalid breakpoint', async () => {
        expect(warnings.length).toBe(1);
        expect(warnings[0]).toBe(
          '[Ionic Warning]: [ion-modal] - Attempted to set invalid breakpoint value 0.01. Please double check that the breakpoint value is part of your defined breakpoints.'
        );
      });
    });

    test.describe('sheet modal: valid values', () => {
      test.beforeEach(async ({ page }) => {
        await page.goto('/src/components/modal/test/sheet', config);
        const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

        await page.click('#sheet-modal');
        await ionModalDidPresent.next();
      });

      test('should update the current breakpoint', async ({ page }) => {
        const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
        const modal = page.locator('.modal-sheet');

        await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(0.5));
        await ionBreakpointDidChange.next();

        const breakpoint = await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint());
        expect(breakpoint).toBe(0.5);
      });

      test('should give scrolling back to the content when expanded to the top breakpoint', async ({ page }) => {
        const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
        const modal = page.locator('.modal-sheet');
        const content = modal.locator('ion-content');

        // The sheet starts partially open, so the content doesn't scroll yet.
        await expect(content).toHaveJSProperty('scrollY', false);

        await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(1));
        await ionBreakpointDidChange.next();

        await expect(content).toHaveJSProperty('scrollY', true);
      });

      test('should emit ionBreakpointDidChange', async ({ page }) => {
        const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
        const modal = page.locator('.modal-sheet');

        await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(0.5));
        await ionBreakpointDidChange.next();
        expect(ionBreakpointDidChange.events.length).toBe(1);
      });

      test('should emit ionBreakpointDidChange when breakpoint is set to 0', async ({ page }) => {
        const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
        const modal = page.locator('.modal-sheet');

        await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(0));
        await ionBreakpointDidChange.next();
        expect(ionBreakpointDidChange.events.length).toBe(1);
      });

      test('should emit ionBreakpointDidChange when the sheet is swiped to breakpoint 0', async ({ page }) => {
        const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
        const header = page.locator('.modal-sheet ion-header');

        await dragElementBy(header, page, 0, 125);

        await ionBreakpointDidChange.next();

        expect(ionBreakpointDidChange.events.length).toBe(1);
      });
    });

    test('it should restore content scrolling on dismiss so a reused modal still scrolls', async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);

      await page.setContent(
        `
        <ion-content>
          <ion-button id="open-modal">Open</ion-button>
          <ion-modal trigger="open-modal" initial-breakpoint="0.25">
            <ion-content>
              <ion-button id="dismiss" onclick="modal.dismiss();">Dismiss</ion-button>
            </ion-content>
          </ion-modal>
        </ion-content>
        <script>
          const modal = document.querySelector('ion-modal');
          modal.breakpoints = [0, 0.25, 0.5, 1];
        </script>
      `,
        config
      );

      const modal = page.locator('ion-modal');
      const content = modal.locator('ion-content');
      const openButton = page.locator('#open-modal');
      const dismissButton = page.locator('#dismiss');

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');
      const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');

      await openButton.click();
      await ionModalDidPresent.next();

      // Below the top breakpoint, so the sheet has turned content scrolling off.
      await expect(content).toHaveJSProperty('scrollY', false);

      await dismissButton.click();
      await ionModalDidDismiss.next();

      /**
       * An inline modal reuses this content on the next present. Leaving it
       * switched off means the re-presented sheet reads that as the app's own
       * setting and never scrolls again.
       */
      await expect(content).toHaveJSProperty('scrollY', true);

      await openButton.click();
      await ionModalDidPresent.next();

      await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(1));
      await ionBreakpointDidChange.next();

      await expect(content).toHaveJSProperty('scrollY', true);
    });

    test('it should reset the breakpoint value on dismiss', async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/25245',
      });

      await page.setContent(
        `
        <ion-content>
          <ion-button id="open-modal">Open</ion-button>
          <ion-modal trigger="open-modal" initial-breakpoint="0.25">
            <ion-content>
              <ion-button id="dismiss" onclick="modal.dismiss();">Dismiss</ion-button>
              <ion-button id="set-breakpoint">Set breakpoint</ion-button>
            </ion-content>
          </ion-modal>
        </ion-content>
        <script>
          const modal = document.querySelector('ion-modal');
          const setBreakpointButton = document.querySelector('#set-breakpoint');

          modal.breakpoints = [0.25, 0.5, 1];

          setBreakpointButton.addEventListener('click', () => {
            modal.setCurrentBreakpoint(0.5);
          });
        </script>
      `,
        config
      );

      const modal = page.locator('ion-modal');
      const dismissButton = page.locator('#dismiss');
      const openButton = page.locator('#open-modal');
      const setBreakpointButton = page.locator('#set-breakpoint');

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');
      const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');

      await openButton.click();
      await ionModalDidPresent.next();

      await setBreakpointButton.click();
      await ionBreakpointDidChange.next();

      await dismissButton.click();
      await ionModalDidDismiss.next();

      await openButton.click();
      await ionModalDidPresent.next();

      const breakpoint = await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint());

      expect(breakpoint).toBe(0.25);

      await setBreakpointButton.click();
      await ionBreakpointDidChange.next();

      const updatedBreakpoint = await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint());

      expect(updatedBreakpoint).toBe(0.5);
    });
  });

  test.describe(title('sheet modal: clicking the handle'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);
    });

    test('should advance to the next breakpoint when handleBehavior is cycle', async ({ page }) => {
      const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');

      await page.click('#handle-behavior-cycle-modal');
      await ionModalDidPresent.next();

      const handle = page.locator('ion-modal .modal-handle');

      await handle.click();
      await ionBreakpointDidChange.next();

      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(0.5);

      await handle.click();
      await ionBreakpointDidChange.next();

      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(0.75);

      await handle.click();
      await ionBreakpointDidChange.next();

      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(1);

      await handle.click();
      await ionBreakpointDidChange.next();

      // Advancing from the last breakpoint should change the breakpoint to the first non-zero breakpoint
      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(0.25);
    });

    test('should not advance the breakpoint when handleBehavior is none', async ({ page }) => {
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');

      await page.click('#handle-behavior-none-modal');
      await ionModalDidPresent.next();

      const handle = page.locator('ion-modal .modal-handle');

      await handle.click();

      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(0.25);
    });

    test('should not dismiss the modal when backdrop is clicked and breakpoint is moving', async ({ page }) => {
      const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');

      await page.click('#handle-behavior-cycle-modal');
      await ionModalDidPresent.next();

      const handle = page.locator('ion-modal .modal-handle');
      const backdrop = page.locator('ion-modal ion-backdrop');

      await handle.click();
      await backdrop.click();

      await ionBreakpointDidChange.next();

      await handle.click();

      await ionBreakpointDidChange.next();

      await expect(await modal.evaluate((el: HTMLIonModalElement) => el.getCurrentBreakpoint())).toBe(0.75);
    });
  });

  test.describe(title('sheet modal: accessibility'), () => {
    test('it should allow focus on the drag handle from outside of the modal', async ({ page }) => {
      // In this scenario, the modal is opened and has no backdrop, allowing
      // the background content to be focused. We need to ensure that we can
      // navigate to the drag handle using the keyboard and voiceover/talkback.
      await page.goto('/src/components/modal/test/sheet', config);

      await page.setContent(
        `
        <ion-content>
          <button id="open-modal">Open</button>
          <ion-modal trigger="open-modal" initial-breakpoint="0.25">
            <ion-content>
              <ion-button id="dismiss" onclick="modal.dismiss();">Dismiss</ion-button>
              <ion-button id="set-breakpoint">Set breakpoint</ion-button>
            </ion-content>
          </ion-modal>
        </ion-content>
        <script>
          const modal = document.querySelector('ion-modal');
          const setBreakpointButton = document.querySelector('#set-breakpoint');

          modal.breakpoints = [0.25, 0.5, 1];
          modal.handleBehavior = 'cycle';
          modal.backdropBreakpoint = 1;
          modal.backdropDismiss = false;
          modal.expandToScroll = false;

          setBreakpointButton.addEventListener('click', () => {
            modal.setCurrentBreakpoint(0.5);
          });
        </script>
      `,
        config
      );

      const openButton = page.locator('#open-modal');

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await openButton.click();
      await ionModalDidPresent.next();

      const dragHandle = page.locator('ion-modal .modal-handle');
      await expect(dragHandle).toBeVisible();

      openButton.focus();
      await expect(openButton).toBeFocused();

      // Tab should now bring us to the drag handle
      await page.keyboard.press('Tab');

      await expect(dragHandle).toBeFocused();
    });
  });

  test.describe(title('sheet modal: drag events'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#drag-events');
      await ionModalDidPresent.next();
    });
    test('should emit ionDragStart, ionDragMove, and ionDragEnd events', async ({ page }) => {
      const ionDragStart = await page.spyOnEvent('ionDragStart');
      const ionDragMove = await page.spyOnEvent('ionDragMove');
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      const header = page.locator('.modal-sheet ion-header');

      // Start the drag to verify it emits the events before the gesture ends
      await dragElementBy(header, page, 0, 50, undefined, undefined, false);

      await ionDragStart.next();
      const dragMoveEvent = await ionDragMove.next();

      expect(ionDragStart.length).toBe(1);

      expect(ionDragMove.length).toBeGreaterThan(0);
      expect(Object.keys(dragMoveEvent.detail).sort()).toEqual([
        'currentY',
        'deltaY',
        'progress',
        'snapBreakpoint',
        'velocityY',
      ]);

      expect(ionDragEnd.length).toBe(0);

      /**
       * Drage the modal further to verify it does:
       * - not emit the event again for `ionDragStart`
       * - emit more `ionDragMove` events
       * - emit the `ionDragEnd` event when the gesture ends
       */
      await dragElementBy(header, page, 0, 100);

      const dragEndEvent = await ionDragEnd.next();

      expect(ionDragStart.length).toBe(1);
      expect(ionDragMove.length).toBeGreaterThan(0);

      expect(ionDragEnd.length).toBe(1);
      expect(Object.keys(dragEndEvent.detail).sort()).toEqual([
        'currentY',
        'deltaY',
        'isDismissing',
        'progress',
        'snapBreakpoint',
        'velocityY',
      ]);
    });
    test('should report isDismissing as true when the gesture dismisses the modal', async ({ page }) => {
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      const header = page.locator('.modal-sheet ion-header');
      const headerBox = (await header.boundingBox())!;
      const viewport = page.viewportSize()!;

      /**
       * The sheet starts at breakpoint 0.5, so its header sits near the middle
       * of the viewport and the drag has to stay inside the bottom half.
       * Dragging as far as the viewport allows moves the sheet well past the
       * midpoint between breakpoints 0 and 0.25, so it snaps to 0 and dismisses.
       */
      const dragByY = viewport.height - (headerBox.y + headerBox.height / 2) - 10;

      await dragElementBy(header, page, 0, dragByY);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(true);

      await ionModalDidDismiss.next();
    });
    test('should report isDismissing as false when the sheet snaps to another breakpoint', async ({ page }) => {
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      const header = page.locator('.modal-sheet ion-header');

      // Dragging this little keeps the sheet above breakpoint 0
      await dragElementBy(header, page, 0, 50);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(false);
      await expect(page.locator('ion-modal')).toBeVisible();
    });
  });

  test.describe(title('sheet modal: no intermediate breakpoints'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.click('#short-sheet');
      await ionModalDidPresent.next();
    });

    test('should not dismiss when dragged upwards', async ({ page }) => {
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      const header = page.locator('.modal-sheet ion-header');

      /**
       * The sheet is already fully open, so dragging up cannot take it anywhere.
       * It has to stay open no matter how fast the drag was.
       */
      await dragElementBy(header, page, 0, -50);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(false);
      await expect(page.locator('ion-modal')).toBeVisible();
    });

    test('should dismiss when dragged downwards', async ({ page }) => {
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      const header = page.locator('.modal-sheet ion-header');

      /**
       * Drag far enough that the velocity projection lands past the
       * halfway point of the sheet, causing it to snap to breakpoint 0.
       */
      await dragElementBy(header, page, 0, 200);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(true);

      await ionModalDidDismiss.next();
    });
  });

  test.describe(title('sheet modal: intermediate breakpoints'), () => {
    test('should not shrink when dragged upwards', async ({ page }) => {
      await page.goto('/src/components/modal/test/sheet', config);

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionBreakpointDidChange = await page.spyOnEvent('ionBreakpointDidChange');
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      await page.click('#custom-height-modal');
      await ionModalDidPresent.next();

      const modal = page.locator('ion-modal');

      await modal.evaluate((el: HTMLIonModalElement) => el.setCurrentBreakpoint(1));
      await ionBreakpointDidChange.next();

      const header = page.locator('.modal-sheet ion-header');

      await dragElementBy(header, page, 0, -50);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.snapBreakpoint).toBe(1);
    });
  });

  test.describe(title('sheet modal: late breakpoints binding'), () => {
    test('should not crash when swiped after breakpoints are set after the modal loads', async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setContent(
        `
        <ion-modal initial-breakpoint="1">
          <ion-content>Modal Content</ion-content>
        </ion-modal>
      `,
        config
      );

      const modal = page.locator('ion-modal');

      /**
       * Simulates a JS framework (e.g. Angular with zoneless change detection)
       * applying the `breakpoints` binding after the web component has finished
       * loading. `setContent` resolves after `componentDidLoad`, so this lands
       * too late for the manual `breakpointsChanged()` call in `componentDidLoad`
       * to pick it up
       */
      await modal.evaluate((el: HTMLIonModalElement) => {
        el.breakpoints = [0, 1];
      });

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionModalDidDismiss = await page.spyOnEvent('ionModalDidDismiss');

      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      // Swiping the sheet down should snap it to breakpoint 0 and dismiss it
      // without throwing an error
      const handle = page.locator('ion-modal .modal-handle');
      await expect(handle).toBeVisible();
      await dragElementBy(handle, page, 0, 600);

      // Flush any pending errors from the gesture's end handler
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(pageErrors).toEqual([]);

      await ionModalDidDismiss.next();
    });
  });
});

configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('sheet modal: focus'), () => {
    test('should not overflow the call stack when two cycle sheets are presented back to back', async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setContent(
        `
        <ion-modal id="first" initial-breakpoint="0.5">
          <ion-content>First Sheet</ion-content>
        </ion-modal>
        <ion-modal id="second" initial-breakpoint="0.5">
          <ion-content>Second Sheet</ion-content>
        </ion-modal>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');

      await page.evaluate(() => {
        const first = document.querySelector('#first') as HTMLIonModalElement;
        const second = document.querySelector('#second') as HTMLIonModalElement;
        first.breakpoints = [0, 0.5, 1];
        first.handleBehavior = 'cycle';
        second.breakpoints = [0, 0.5, 1];
        second.handleBehavior = 'cycle';

        // Present both sheets without awaiting the first
        void first.present();
        void second.present();
      });

      await ionModalDidPresent.next();
      await ionModalDidPresent.next();

      // Flush any pending errors from the focus trap
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(pageErrors).toEqual([]);
    });

    test('should not overflow the call stack when focusing a sheet covered by a popover', async ({ page }) => {
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setContent(
        `
        <ion-modal id="sheet" initial-breakpoint="0.5">
          <ion-content>Sheet</ion-content>
        </ion-modal>
        <ion-popover id="popover">
          <ion-content>Popover</ion-content>
        </ion-popover>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const ionPopoverDidPresent = await page.spyOnEvent('ionPopoverDidPresent');

      await page.evaluate(async () => {
        const sheet = document.querySelector('#sheet') as HTMLIonModalElement;
        sheet.breakpoints = [0, 0.5, 1];
        sheet.handleBehavior = 'cycle';
        await sheet.present();

        const popover = document.querySelector('#popover') as HTMLIonPopoverElement;
        await popover.present();
      });

      await ionModalDidPresent.next();
      await ionPopoverDidPresent.next();

      await page.evaluate(() => {
        const sheet = document.querySelector('#sheet') as HTMLIonModalElement;
        sheet.focus();
      });

      // Flush any pending errors from the focus trap
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(pageErrors).toEqual([]);
    });
  });
});
