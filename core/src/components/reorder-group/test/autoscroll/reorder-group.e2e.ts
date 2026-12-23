import { expect, type Locator, type Page } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * How long the pointer is held still before the scroll position is
 * read again. This is part of the interaction being tested rather
 * than a wait for a condition, since a pointer that is not moving
 * produces no events for a polling assertion to observe.
 */
const HOLD_TIMEOUT = 1000;

/**
 * Reorder group does not have per-mode styles
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('reorder group: autoscroll'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/src/components/reorder-group/test/autoscroll`, config);
    });

    test('should keep scrolling down while an item is held at the bottom edge', async ({ page }) => {
      const items = page.locator('ion-item');
      const ionReorderComplete = await page.spyOnEvent('ionReorderComplete');

      const { scrolled } = await dragIntoMarginAndHold(page, 'bottom');
      expect(scrolled).toBeGreaterThan(100);

      await page.mouse.up();
      await ionReorderComplete.next();

      // The first item should have been dragged to a later index. The
      // item is moved in the frame after `complete()` runs, so the
      // new order is polled for rather than read once.
      await expect.poll(async () => (await getItemTexts(items)).indexOf('Item 1')).toBeGreaterThan(0);
    });

    test('should keep scrolling up while an item is held at the top edge', async ({ page }) => {
      const items = page.locator('ion-item');
      const ionReorderComplete = await page.spyOnEvent('ionReorderComplete');

      const { scrolled } = await dragIntoMarginAndHold(page, 'top');
      expect(scrolled).toBeGreaterThan(100);

      await page.mouse.up();
      await ionReorderComplete.next();

      // The last item should have been dragged to an earlier index. The
      // item is moved in the frame after `complete()` runs, so the new
      // order is polled for rather than read once.
      const itemCount = await items.count();
      await expect.poll(async () => (await getItemTexts(items)).indexOf('Item 30')).toBeLessThan(itemCount - 1);
    });
  });
});

/**
 * Drags a reorder handle into the top or bottom scroll margin of
 * `ion-content`, then holds the pointer still. Returns how far the
 * content scrolled while the pointer was held.
 */
const dragIntoMarginAndHold = async (page: Page, edge: 'top' | 'bottom') => {
  const content = page.locator('ion-content');
  const items = page.locator('ion-item');

  if (edge === 'top') {
    // Start with the list scrolled all the way down.
    await content.evaluate(async (el: HTMLIonContentElement) => {
      await el.scrollToBottom(0);
    });
  }

  // Drag the first item down for the bottom edge and the last item
  // up for the top edge.
  const item = edge === 'top' ? items.last() : items.first();
  const handle = item.locator('ion-reorder');

  const box = await handle.boundingBox();
  if (!box) {
    throw new Error('The reorder handle is not visible.');
  }

  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  const endY = edge === 'top' ? 80 : page.viewportSize()!.height - 20;

  await page.mouse.move(startX, startY);
  await page.mouse.down();

  // Move the pointer into the scroll margin in a few steps so the
  // drag gesture is captured. The pointer only moves on explicit
  // mouse moves, so it is held still afterwards.
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(startX, startY + (endY - startY) * (i / steps));
    // The gesture handles one move per frame. Safari can receive all of the
    // moves within a single frame, so wait for a repaint between them.
    await page.evaluate(() => new Promise(requestAnimationFrame));
  }

  /**
   * Hold the pointer still, then verify the content kept scrolling
   * during the hold.
   */
  const scrollTopBeforeHold = await getScrollTop(content);
  await page.waitForTimeout(HOLD_TIMEOUT);
  const scrollTopAfterHold = await getScrollTop(content);

  return {
    scrolled: Math.abs(scrollTopAfterHold - scrollTopBeforeHold),
  };
};

const getScrollTop = (content: Locator) => {
  return content.evaluate(async (el: HTMLIonContentElement) => {
    const scrollEl = await el.getScrollElement();
    return scrollEl.scrollTop;
  });
};

const getItemTexts = async (items: Locator) => {
  return (await items.allInnerTexts()).map((text) => text.trim());
};
