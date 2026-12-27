import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, emulateLegacySafari, test } from '@utils/test/playwright';

/**
 * Distinct values for every side so that each assertion can tell
 * start padding apart from end padding.
 */
const ITEM_STYLES = `
  <style>
    ion-item {
      --padding-start: 16px;
      --padding-end: 8px;
      --inner-padding-start: 4px;
      --inner-padding-end: 12px;
    }

    .start {
      width: 24px;
      height: 24px;
    }
  </style>
`;

const ITEM_MARKUP = `
  <ion-item>
    <div slot="start" class="start"></div>
    <ion-label>Label</ion-label>
  </ion-item>
`;

const getPadding = async (page: E2EPage) => {
  return page.locator('ion-item').evaluate((item: HTMLElement) => {
    const native = getComputedStyle(item.shadowRoot!.querySelector('.item-native')!);
    const inner = getComputedStyle(item.shadowRoot!.querySelector('.item-inner')!);

    return {
      native: { left: native.paddingLeft, right: native.paddingRight },
      inner: { left: inner.paddingLeft, right: inner.paddingRight },
    };
  });
};

/**
 * Distance between the start slot and the right edge of the item.
 */
const getStartSlotGap = async (page: E2EPage) => {
  const itemBox = (await page.locator('ion-item').boundingBox())!;
  const slotBox = (await page.locator('[slot="start"]').boundingBox())!;

  return Math.round(itemBox.x + itemBox.width - (slotBox.x + slotBox.width));
};

/**
 * This behavior does not vary across modes.
 */
configs({ modes: ['ios'], directions: ['rtl'] }).forEach(({ config, title }) => {
  test.describe(title('item: rtl padding'), () => {
    test('should place start padding on the start side without :dir() support', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30106',
      });

      await page.setContent(`${ITEM_STYLES}${ITEM_MARKUP}`, config);
      await emulateLegacySafari(page.locator('ion-item'));

      const padding = await getPadding(page);
      const gap = await getStartSlotGap(page);

      expect(padding.native).toEqual({ left: '8px', right: '16px' });
      expect(padding.inner).toEqual({ left: '12px', right: '4px' });
      expect(gap).toBe(16);
    });
  });
});
