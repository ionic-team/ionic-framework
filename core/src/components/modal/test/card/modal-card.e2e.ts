import { expect } from '@playwright/test';
import { configs, dragElementBy, test } from '@utils/test/playwright';

import { CardModalPage } from '../fixtures';

/**
 * This behavior does not vary across directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('card modal: rendering'), () => {
    let cardModalPage: CardModalPage;
    test.beforeEach(async ({ page }) => {
      cardModalPage = new CardModalPage(page);
      await cardModalPage.navigate('/src/components/modal/test/card', config);
    });
    test('should not have visual regressions', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#card');

      await expect(page).toHaveScreenshot(screenshot(`modal-card-present`));
    });
  });

  test.describe(title('card modal: scenario rendering'), () => {
    let cardModalPage: CardModalPage;
    test.beforeEach(async ({ page }) => {
      cardModalPage = new CardModalPage(page);
      await cardModalPage.navigate('/src/components/modal/test/card', config);
    });
    test('should not have visual regressions with custom modal', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#card-custom');

      await expect(page).toHaveScreenshot(screenshot(`modal-card-custom-present`));
    });
    test('should not have visual regressions with stacked cards', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#card');
      await cardModalPage.openModalByTrigger('.add');

      // Firefox only: Move the mouse away from the ".add" button
      // so the button's hover state is not captured in the
      // screenshot
      await page.mouse.move(0, 0);

      await expect(page).toHaveScreenshot(screenshot(`modal-card-stacked-present`));
    });
    test('should not have visual regressions with stacked custom cards', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#card-custom');
      await cardModalPage.openModalByTrigger('.add');

      // Firefox only: Move the mouse away from the ".add" button
      // so the button's hover state is not captured in the
      // screenshot
      await page.mouse.move(0, 0);

      await expect(page).toHaveScreenshot(screenshot(`modal-card-custom-stacked-present`));
    });
  });

  test.describe(title('card modal: functionality'), () => {
    let cardModalPage: CardModalPage;
    test.beforeEach(async ({ page }) => {
      cardModalPage = new CardModalPage(page);
      await cardModalPage.navigate('/src/components/modal/test/card', config);
    });
    test.describe(title('card modal: swipe to close'), () => {
      test('it should swipe to close when swiped on the header', async () => {
        await cardModalPage.openModalByTrigger('#card');
        await cardModalPage.swipeToCloseModal('ion-modal ion-header');
      });
      test('it should swipe to close when swiped on the content', async () => {
        await cardModalPage.openModalByTrigger('#card');
        await cardModalPage.swipeToCloseModal('ion-modal ion-content');
      });
      test('it should not swipe to close when swiped on the content but the content is scrolled', async ({ page }) => {
        const modal = await cardModalPage.openModalByTrigger('#card');

        const content = (await page.$('ion-modal ion-content'))!;
        await content.evaluate((el: HTMLIonContentElement) => el.scrollToBottom(0));

        await cardModalPage.swipeToCloseModal('ion-modal ion-content', false);

        await content.waitForElementState('stable');
        await expect(modal).toBeVisible();
      });
      test('it should not swipe to close when swiped on the content but the content is scrolled even when content is replaced', async ({
        page,
      }) => {
        const modal = await cardModalPage.openModalByTrigger('#card');

        await page.click('ion-button.replace');

        const content = (await page.$('ion-modal ion-content'))!;
        await content.evaluate((el: HTMLIonContentElement) => el.scrollToBottom(0));

        await cardModalPage.swipeToCloseModal('ion-modal ion-content', false);

        await content.waitForElementState('stable');
        await expect(modal).toBeVisible();
      });
      test('content should be scrollable after gesture ends', async ({ page }) => {
        await cardModalPage.openModalByTrigger('#card');
        await cardModalPage.swipeToCloseModal('ion-modal ion-content', false, 20);

        const content = page.locator('ion-modal ion-content');
        await expect(content).toHaveJSProperty('scrollY', true);
      });
    });
  });

  test.describe(title('card modal: drag events'), () => {
    let cardModalPage: CardModalPage;

    test.beforeEach(async ({ page }) => {
      cardModalPage = new CardModalPage(page);
      await cardModalPage.navigate('/src/components/modal/test/card', config);
    });

    test('should emit ionDragStart, ionDragMove, and ionDragEnd events', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#drag-events');

      const ionDragStart = await page.spyOnEvent('ionDragStart');
      const ionDragMove = await page.spyOnEvent('ionDragMove');
      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      const header = page.locator('.modal-card ion-header');

      // Start the drag to verify it emits the events before the gesture ends
      await dragElementBy(header, page, 0, 50, undefined, undefined, false);

      await ionDragStart.next();
      const dragMoveEvent = await ionDragMove.next();

      expect(ionDragStart.length).toBe(1);

      expect(ionDragMove.length).toBeGreaterThan(0);
      expect(Object.keys(dragMoveEvent.detail).sort()).toEqual(['currentY', 'deltaY', 'progress', 'velocityY']);

      expect(ionDragEnd.length).toBe(0);

      /**
       * Drag the modal further to verify it does:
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
        'velocityY',
      ]);
    });

    test('should report isDismissing as true when the gesture dismisses the modal', async ({ page }) => {
      await cardModalPage.openModalByTrigger('#card');

      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      /**
       * `swipeToCloseModal` drags 300px and waits for `ionModalDidDismiss`,
       * so the modal is known to have dismissed by the time the event
       * detail is checked.
       */
      await cardModalPage.swipeToCloseModal('ion-modal ion-header');

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(true);
    });

    test('should report isDismissing as false when the modal settles back open', async ({ page }) => {
      const modal = await cardModalPage.openModalByTrigger('#card');

      const ionDragEnd = await page.spyOnEvent('ionDragEnd');

      // 20px is short enough that the gesture never passes the dismiss threshold
      await cardModalPage.swipeToCloseModal('ion-modal ion-header', false, 20);

      const dragEndEvent = await ionDragEnd.next();

      expect(dragEndEvent.detail.isDismissing).toBe(false);
      await expect(modal).toBeVisible();
    });
  });

  test.describe(title('card modal: shorter app'), () => {
    test('should follow the pointer when the app is shorter than the window', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/28542',
      });

      /**
       * The bottom margin shortens ion-app the way the keyboard does
       * with the Capacitor keyboard resize mode set to `ionic`.
       */
      await page.setContent(
        `
        <ion-app style="margin-bottom: 300px">
          <div class="ion-page" id="main">
            <ion-content>Main</ion-content>
          </div>
          <ion-modal>
            <ion-header>
              <ion-toolbar>
                <ion-title>Card</ion-title>
              </ion-toolbar>
            </ion-header>
            <ion-content>Modal Content</ion-content>
          </ion-modal>
        </ion-app>
        <script>
          document.querySelector('ion-modal').presentingElement = document.querySelector('#main');
        </script>
      `,
        config
      );

      const ionModalDidPresent = await page.spyOnEvent('ionModalDidPresent');
      const modal = page.locator('ion-modal');
      await modal.evaluate((el: HTMLIonModalElement) => el.present());
      await ionModalDidPresent.next();

      const wrapper = page.locator('ion-modal .modal-wrapper');
      const startTop = (await wrapper.boundingBox())!.y;

      // Hold the drag so the wrapper position can be read mid-gesture
      await dragElementBy(page.locator('ion-modal ion-header'), page, 0, 100, undefined, undefined, false);

      const draggedBy = (await wrapper.boundingBox())!.y - startTop;
      await page.mouse.up();

      /**
       * The gesture starts after a few pixels, so the modal trails the
       * pointer, by more in WebKit. It should never move past the pointer.
       */
      expect(draggedBy).toBeGreaterThan(60);
      expect(draggedBy).toBeLessThanOrEqual(100);
    });
  });
});
