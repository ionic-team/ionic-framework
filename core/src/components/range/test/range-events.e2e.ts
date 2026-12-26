import { expect } from '@playwright/test';
import { configs, dragElementBy, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('range: events:'), () => {
    test.describe('range: knob events', () => {
      test('should emit start/end events', async ({ page }) => {
        /**
         * Requires padding to prevent the knob from being clipped.
         * If it's clipped, then the value might be one off.
         * For example, if the knob is clipped on the right, then the value
         * will be 99 instead of 100.
         */
        await page.setContent(
          `
          <div style="padding: 0 20px">
            <ion-range aria-label="Range" value="20"></ion-range>
          </div>
        `,
          config
        );

        const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
        const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

        const rangeEl = page.locator('ion-range');

        /**
         * Verify both events fire if range is dragged.
         */
        await dragElementBy(rangeEl, page, 180);

        await rangeStart.next();
        await rangeEnd.next();

        // Once the knob is dragged, the start event should fire with
        // the initial value.
        expect(rangeStart).toHaveReceivedEventDetail({ value: 20, knob: 'A', position: 'lower' });
        // Once the knob is released, the end event should fire with
        // the final value.
        expect(rangeEnd).toHaveReceivedEventDetail({ value: 100, knob: 'A', position: 'lower' });

        /**
         * Verify both events fire if range is tapped without dragging.
         */
        await dragElementBy(rangeEl, page, 0, 0);

        await rangeStart.next();
        await rangeEnd.next();

        // Once the tap is released, the start event should fire with
        // the initial value.
        expect(rangeStart).toHaveReceivedEventDetail({ value: 100, knob: 'A', position: 'lower' });
        // Once the tap is released, the end event should fire with
        // the final value.
        expect(rangeEnd).toHaveReceivedEventDetail({ value: 50, knob: 'A', position: 'lower' });
      });

      test('should emit start/end events, keyboard', async ({ page }) => {
        await page.setContent(`<ion-range aria-label="Range" value="20"></ion-range>`, config);

        const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
        const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

        await page.keyboard.press('Tab'); // focus first range
        await page.keyboard.press('ArrowRight');

        await rangeStart.next();
        await rangeEnd.next();

        expect(rangeStart).toHaveReceivedEventDetail({ value: 20, knob: 'A', position: 'lower' });
        expect(rangeEnd).toHaveReceivedEventDetail({ value: 21, knob: 'A', position: 'lower' });
      });

      test.describe('dual knobs', () => {
        test.beforeEach(async ({ page }) => {
          /**
           * Requires padding to prevent the knobs from being clipped.
           */
          await page.setContent(
            `
            <div style="padding: 0 20px">
              <ion-range aria-label="Range" dual-knobs="true"></ion-range>
            </div>
            <script>
              document.querySelector('ion-range').value = { lower: 20, upper: 80 };
            </script>
          `,
            config
          );
        });

        test('should report which knob is dragged', async ({ page }) => {
          const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
          const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

          const knobB = page.locator('ion-range .range-knob-handle-b');
          const knobBox = (await knobB.boundingBox())!;
          const sliderBox = (await page.locator('ion-range .range-slider').boundingBox())!;

          // Drag knob B just past the end of the slider so it lands on the max value.
          const dragByX = sliderBox.x + sliderBox.width + 10 - (knobBox.x + knobBox.width / 2);
          await dragElementBy(knobB, page, dragByX);

          await rangeStart.next();
          await rangeEnd.next();

          expect(rangeStart).toHaveReceivedEventDetail({
            value: { lower: 20, upper: 80 },
            knob: 'B',
            position: 'upper',
          });
          expect(rangeEnd).toHaveReceivedEventDetail({
            value: { lower: 20, upper: 100 },
            knob: 'B',
            position: 'upper',
          });
        });

        test('should report the position before and after a knob is dragged past the other', async ({ page }) => {
          const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
          const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

          const knobA = page.locator('ion-range .range-knob-handle-a');
          const knobBox = (await knobA.boundingBox())!;
          const sliderBox = (await page.locator('ion-range .range-slider').boundingBox())!;

          // Drag knob A just past the end of the slider so it lands on the max value.
          const dragByX = sliderBox.x + sliderBox.width + 10 - (knobBox.x + knobBox.width / 2);
          await dragElementBy(knobA, page, dragByX);

          await rangeStart.next();
          await rangeEnd.next();

          expect(rangeStart).toHaveReceivedEventDetail({
            value: { lower: 20, upper: 80 },
            knob: 'A',
            position: 'lower',
          });
          expect(rangeEnd).toHaveReceivedEventDetail({
            value: { lower: 80, upper: 100 },
            knob: 'A',
            position: 'upper',
          });
        });

        test('should report the knob closest to where the bar is tapped', async ({ page }) => {
          const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
          const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

          const box = (await page.locator('ion-range .range-slider').boundingBox())!;

          // Tap at 90%, which is closer to knob B (80) than knob A (20).
          await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);

          await rangeStart.next();
          await rangeEnd.next();

          expect(rangeStart).toHaveReceivedEventDetail({
            value: { lower: 20, upper: 80 },
            knob: 'B',
            position: 'upper',
          });
          expect(rangeEnd).toHaveReceivedEventDetail({ value: { lower: 20, upper: 90 }, knob: 'B', position: 'upper' });
        });

        test('should report which knob is moved with the keyboard', async ({ page }) => {
          const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
          const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

          await page.locator('ion-range .range-knob-handle-b').focus();
          await page.keyboard.press('ArrowRight');

          await rangeStart.next();
          await rangeEnd.next();

          expect(rangeStart).toHaveReceivedEventDetail({
            value: { lower: 20, upper: 80 },
            knob: 'B',
            position: 'upper',
          });
          expect(rangeEnd).toHaveReceivedEventDetail({ value: { lower: 20, upper: 81 }, knob: 'B', position: 'upper' });
        });

        test('should report the position before and after a knob crosses the other with the keyboard', async ({
          page,
        }) => {
          const range = page.locator('ion-range');
          await range.evaluate((el: HTMLIonRangeElement) => (el.value = { lower: 50, upper: 50 }));
          await page.waitForChanges();

          const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
          const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

          await page.locator('ion-range .range-knob-handle-a').focus();
          await page.keyboard.press('ArrowRight');

          await rangeStart.next();
          await rangeEnd.next();

          expect(rangeStart).toHaveReceivedEventDetail({
            value: { lower: 50, upper: 50 },
            knob: 'A',
            position: 'lower',
          });
          expect(rangeEnd).toHaveReceivedEventDetail({ value: { lower: 50, upper: 51 }, knob: 'A', position: 'upper' });
        });
      });

      test('should emit end event on tap', async ({ page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/28487',
        });

        await page.setContent(`<ion-range aria-label="Range" value="20"></ion-range>`, config);

        const range = page.locator('ion-range');
        const rangeEndSpy = await page.spyOnEvent('ionKnobMoveEnd');
        const rangeBoundingBox = await range.boundingBox();
        /**
         * Coordinates for the click event.
         * These need to be near the end of the range
         * (or anything that isn't the current value).
         *
         * The number 50 is arbitrary, but it should be
         * less than the width of the range.
         */
        const x = rangeBoundingBox!.width - 50;
        // The y coordinate is the middle of the range.
        const y = rangeBoundingBox!.height / 2;

        // Click near the end of the range.
        await range.click({
          position: { x, y },
        });

        await rangeEndSpy.next();

        expect(rangeEndSpy.length).toBe(1);
      });
    });

    test.describe('ionChange', () => {
      test('should not emit if the value is set programmatically', async ({ page }) => {
        await page.setContent(`<ion-range aria-label="range"></ion-range>`, config);

        const range = page.locator('ion-range');
        const ionChangeSpy = await page.spyOnEvent('ionChange');

        await range.evaluate((el: HTMLIonRangeElement) => {
          el.value = 50;
        });

        await page.waitForChanges();

        expect(ionChangeSpy).toHaveReceivedEventTimes(0);

        // Update the value again to make sure it doesn't emit a second time
        await range.evaluate((el: HTMLIonRangeElement) => {
          el.value = 60;
        });

        await page.waitForChanges();

        expect(ionChangeSpy).toHaveReceivedEventTimes(0);
      });

      test('should emit when the knob is released', async ({ page }) => {
        /**
         * Requires padding to prevent the knob from being clipped.
         * If it's clipped, then the value might be one off.
         * For example, if the knob is clipped on the right, then the value
         * will be 99 instead of 100.
         */
        await page.setContent(
          `
          <div style="padding: 0 20px">
            <ion-range aria-label="Range"></ion-range>
          </div>
        `,
          config
        );

        const rangeEl = page.locator('ion-range');
        const ionChangeSpy = await page.spyOnEvent('ionChange');

        await dragElementBy(rangeEl, page, 100);

        await ionChangeSpy.next();

        expect(ionChangeSpy).toHaveReceivedEventTimes(1);
      });

      test('should emit when the knob is moved with the keyboard', async ({ page }) => {
        await page.setContent(`<ion-range aria-label="range" value="50"></ion-range>`, config);

        const rangeHandle = page.locator('ion-range .range-knob-handle');
        const ionChangeSpy = await page.spyOnEvent('ionChange');

        await rangeHandle.click();

        await page.keyboard.press('ArrowLeft');
        await ionChangeSpy.next();

        expect(ionChangeSpy).toHaveReceivedEventDetail({ value: 49 });

        await page.keyboard.press('ArrowRight');
        await ionChangeSpy.next();

        expect(ionChangeSpy).toHaveReceivedEventDetail({ value: 50 });

        await page.keyboard.press('ArrowUp');
        await ionChangeSpy.next();

        expect(ionChangeSpy).toHaveReceivedEventDetail({ value: 51 });

        await page.keyboard.press('ArrowDown');
        await ionChangeSpy.next();

        expect(ionChangeSpy).toHaveReceivedEventDetail({ value: 50 });
      });
    });

    test.describe('ionInput', () => {
      test('should emit when the knob is dragged', async ({ page }) => {
        /**
         * Requires padding to prevent the knob from being clipped.
         * If it's clipped, then the value might be one off.
         * For example, if the knob is clipped on the right, then the value
         * will be 99 instead of 100.
         */
        await page.setContent(
          `
          <div style="padding: 0 20px">
            <ion-range aria-label="range"></ion-range>
          </div>
        `,
          config
        );

        const rangeEl = page.locator('ion-range');
        const ionInputSpy = await page.spyOnEvent('ionInput');

        await dragElementBy(rangeEl, page, 100);

        await ionInputSpy.next();

        expect(ionInputSpy).toHaveReceivedEvent();
      });

      test('should not emit when the value does not change', async ({ page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/29619',
        });

        /**
         * Requires padding to prevent the knob from being clipped.
         * If it's clipped, then the value might be one off.
         * For example, if the knob is clipped on the right, then the value
         * will be 99 instead of 100.
         */
        await page.setContent(
          `
          <div style="padding: 0 20px">
            <ion-range aria-label="range"></ion-range>
          </div>
        `,
          config
        );

        const rangeHandle = page.locator('ion-range .range-knob-handle');
        const ionInputSpy = await page.spyOnEvent('ionInput');

        const rangeHandleBoundingBox = await rangeHandle.boundingBox();
        const x = rangeHandleBoundingBox!.width / 2;
        const y = rangeHandleBoundingBox!.height / 2;

        // Click in the middle of the knob to prevent the knob from moving.
        await rangeHandle.click({
          position: { x, y },
        });

        expect(ionInputSpy).not.toHaveReceivedEvent();
      });

      test('should emit when the knob is moved with the keyboard', async ({ page }) => {
        await page.setContent(`<ion-range aria-label="range" value="50"></ion-range>`, config);

        const rangeHandle = page.locator('ion-range .range-knob-handle');
        const ionInputSpy = await page.spyOnEvent('ionInput');

        await rangeHandle.click();

        await page.keyboard.press('ArrowLeft');
        await ionInputSpy.next();

        expect(ionInputSpy).toHaveReceivedEventDetail({ value: 49 });

        await page.keyboard.press('ArrowRight');
        await ionInputSpy.next();

        expect(ionInputSpy).toHaveReceivedEventDetail({ value: 50 });

        await page.keyboard.press('ArrowUp');
        await ionInputSpy.next();

        expect(ionInputSpy).toHaveReceivedEventDetail({ value: 51 });

        await page.keyboard.press('ArrowDown');
        await ionInputSpy.next();

        expect(ionInputSpy).toHaveReceivedEventDetail({ value: 50 });
      });
    });
  });
});

/**
 * This behavior does not vary across modes. LTR is
 * covered by the dual knobs tests.
 */
configs({ modes: ['ios'], directions: ['rtl'] }).forEach(({ title, config }) => {
  test.describe(title('range: events:'), () => {
    test('should report the knob closest to where the bar is tapped', async ({ page }) => {
      /**
       * Requires padding to prevent the knobs from being clipped.
       */
      await page.setContent(
        `
        <div style="padding: 0 20px">
          <ion-range aria-label="Range" dual-knobs="true"></ion-range>
        </div>
        <script>
          document.querySelector('ion-range').value = { lower: 20, upper: 80 };
        </script>
      `,
        config
      );

      const rangeStart = await page.spyOnEvent('ionKnobMoveStart');
      const rangeEnd = await page.spyOnEvent('ionKnobMoveEnd');

      const box = (await page.locator('ion-range .range-slider').boundingBox())!;

      // In RTL, tapping at 10% from the left is 90% of the value, closer to knob B (80).
      await page.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2);

      await rangeStart.next();
      await rangeEnd.next();

      expect(rangeStart).toHaveReceivedEventDetail({
        value: { lower: 20, upper: 80 },
        knob: 'B',
        position: 'upper',
      });
      expect(rangeEnd).toHaveReceivedEventDetail({ value: { lower: 20, upper: 90 }, knob: 'B', position: 'upper' });
    });
  });
});

/**
 * The last tick sticks out past the end of the slider by a
 * different amount in each mode, so this is tested in both modes.
 */
configs({ directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('range: events: ticks'), () => {
    test('should select the max value when clicking the last tick', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30738',
      });

      await page.setContent(
        `
        <style>
          ion-range::part(tick),
          ion-range::part(tick-active) {
            width: 20px;
          }
        </style>

        <div style="padding: 0 40px">
          <ion-range aria-label="Range" value="20" step="10" snaps="true" ticks="true"></ion-range>
        </div>
      `,
        config
      );

      const range = page.locator('ion-range');
      const ionChangeSpy = await page.spyOnEvent('ionChange');

      const sliderBox = await range.locator('.range-slider').boundingBox();
      const lastTickBox = await range.locator('.range-tick').last().boundingBox();

      // Click the part of the last tick that sticks out past the end of the slider.
      const sliderEnd = sliderBox!.x + sliderBox!.width;
      const lastTickEnd = lastTickBox!.x + lastTickBox!.width;
      expect(lastTickEnd).toBeGreaterThan(sliderEnd + 2);

      await page.mouse.click((sliderEnd + lastTickEnd) / 2, lastTickBox!.y + lastTickBox!.height / 2);

      await ionChangeSpy.next();

      expect(ionChangeSpy).toHaveReceivedEventDetail({ value: 100 });
    });
  });
});
