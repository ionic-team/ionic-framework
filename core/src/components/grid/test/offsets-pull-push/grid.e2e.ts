// TODO(FW-7557): Remove this in v11.
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * ion-grid does not have different styling per-mode
 */
configs({ modes: ['md'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('grid: pull/push'), () => {
    test('should not have visual regressions', async ({ page }) => {
      await page.goto(`/src/components/grid/test/offsets-pull-push`, config);

      await page.setIonViewport();

      await expect(page).toHaveScreenshot(screenshot('grid-pull-push'));
    });
  });
});

/**
 * ion-grid does not have different styling per-mode
 */
configs({ modes: ['md'] }).forEach(({ title, config }) => {
  test.describe(title('grid: push and pull'), () => {
    test('should move the pushed column to the end of the row', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-7565',
      });

      await page.setContent(
        `
        <ion-grid>
          <ion-row>
            <ion-col id="pushed" size="9" push="3">1</ion-col>
            <ion-col id="pulled" size="3" pull="9">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      const rowBox = await page.locator('ion-row').boundingBox();
      const pushedBox = await page.locator('#pushed').boundingBox();
      const pulledBox = await page.locator('#pulled').boundingBox();

      if (config.direction === 'rtl') {
        expect(pulledBox!.x + pulledBox!.width).toBeCloseTo(rowBox!.x + rowBox!.width, 0);
        expect(pushedBox!.x + pushedBox!.width).toBeCloseTo(rowBox!.x + rowBox!.width - pulledBox!.width, 0);
      } else {
        expect(pulledBox!.x).toBeCloseTo(rowBox!.x, 0);
        expect(pushedBox!.x).toBeCloseTo(rowBox!.x + pulledBox!.width, 0);
      }
    });

    test('should line up a pushed column with an offset column when the row has a gap', async ({ page }) => {
      await page.setContent(
        `
        <ion-grid>
          <ion-row style="--ion-row-gap: 16px">
            <ion-col id="pushed" size="3" push="3">1</ion-col>
          </ion-row>
          <ion-row style="--ion-row-gap: 16px">
            <ion-col id="offset" size="3" offset="3">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      const pushedBox = await page.locator('#pushed').boundingBox();
      const offsetBox = await page.locator('#offset').boundingBox();

      expect(pushedBox!.x).toBeCloseTo(offsetBox!.x, 0);
    });

    test('should pull a column back to the row start when the row has a gap', async ({ page }) => {
      await page.setContent(
        `
        <ion-grid>
          <ion-row style="--ion-row-gap: 16px">
            <ion-col id="first" size="3">1</ion-col>
            <ion-col id="pulled" size="3" pull="3">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      const firstBox = await page.locator('#first').boundingBox();
      const pulledBox = await page.locator('#pulled').boundingBox();

      expect(pulledBox!.x).toBeCloseTo(firstBox!.x, 0);
    });

    test('should apply push over pull without moving the next column', async ({ page }) => {
      await page.setContent(
        `
        <ion-grid>
          <ion-row>
            <ion-col id="both" size="3" push="3" pull="3">1</ion-col>
            <ion-col id="next" size="3">2</ion-col>
          </ion-row>
          <ion-row>
            <ion-col id="pushed" size="3" push="3">1</ion-col>
          </ion-row>
          <ion-row>
            <ion-col size="3">1</ion-col>
            <ion-col id="unshifted" size="3">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      const bothBox = await page.locator('#both').boundingBox();
      const pushedBox = await page.locator('#pushed').boundingBox();
      const nextBox = await page.locator('#next').boundingBox();
      const unshiftedBox = await page.locator('#unshifted').boundingBox();

      expect(bothBox!.x).toBeCloseTo(pushedBox!.x, 0);
      expect(nextBox!.x).toBeCloseTo(unshiftedBox!.x, 0);
    });

    test('should use the push and pull values of the matching breakpoint', async ({ page }) => {
      // 800px is above the md breakpoint (768px)
      await page.setViewportSize({ width: 800, height: 600 });

      await page.setContent(
        `
        <ion-grid>
          <ion-row>
            <ion-col id="pushed" size="3" size-md="6" push="9" push-md="6">1</ion-col>
            <ion-col id="pulled" size="9" size-md="6" pull="3" pull-md="6">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      const rowBox = await page.locator('ion-row').boundingBox();
      const pushedBox = await page.locator('#pushed').boundingBox();
      const pulledBox = await page.locator('#pulled').boundingBox();

      expect(pushedBox!.width).toBeCloseTo(pulledBox!.width, 0);

      if (config.direction === 'rtl') {
        expect(pulledBox!.x + pulledBox!.width).toBeCloseTo(rowBox!.x + rowBox!.width, 0);
        expect(pushedBox!.x + pushedBox!.width).toBeCloseTo(rowBox!.x + rowBox!.width - pulledBox!.width, 0);
      } else {
        expect(pulledBox!.x).toBeCloseTo(rowBox!.x, 0);
        expect(pushedBox!.x).toBeCloseTo(rowBox!.x + pulledBox!.width, 0);
      }
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('grid: push and pull warning'), () => {
    test('should warn once that push and pull are deprecated', async ({ page }) => {
      const logs: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'warning') {
          logs.push(msg.text());
        }
      });

      await page.setContent(
        `
        <ion-grid>
          <ion-row>
            <ion-col push="3">1</ion-col>
            <ion-col pull="3">2</ion-col>
          </ion-row>
        </ion-grid>
      `,
        config
      );

      expect(logs.length).toBe(1);
      expect(logs[0]).toContain(
        '[Ionic Warning]: [ion-col] - The pull and push properties are deprecated and will be removed in a future major version. Use the combination of size and order properties to achieve the same effect, or offset when a column only needs to move toward the end of the row.'
      );
    });
  });
});
