import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, emulateLegacySafari, test } from '@utils/test/playwright';

/**
 * Distinct values for every side so that each assertion can tell
 * start padding apart from end padding.
 */
const CONTENT = `
  <style>
    ion-item-divider {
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

  <ion-item-divider>
    <div slot="start" class="start"></div>
    <ion-label>Label</ion-label>
  </ion-item-divider>
`;

const getPadding = async (page: E2EPage) => {
  return page.locator('ion-item-divider').evaluate((divider: HTMLElement) => {
    const host = getComputedStyle(divider);
    const inner = getComputedStyle(divider.shadowRoot!.querySelector('.item-divider-inner')!);

    return {
      host: { left: host.paddingLeft, right: host.paddingRight },
      inner: { left: inner.paddingLeft, right: inner.paddingRight },
    };
  });
};

/**
 * Distance between the start slot and the right edge of the divider.
 */
const getStartSlotGap = async (page: E2EPage) => {
  const dividerBox = (await page.locator('ion-item-divider').boundingBox())!;
  const slotBox = (await page.locator('[slot="start"]').boundingBox())!;

  return Math.round(dividerBox.x + dividerBox.width - (slotBox.x + slotBox.width));
};

/**
 * This behavior does not vary across modes.
 */
configs({ modes: ['ios'], directions: ['rtl'] }).forEach(({ config, title }) => {
  test.describe(title('item-divider: rtl padding'), () => {
    test('should place start padding on the start side', async ({ page }) => {
      await page.setContent(CONTENT, config);

      expect(await getPadding(page)).toEqual({
        host: { left: '8px', right: '16px' },
        inner: { left: '12px', right: '4px' },
      });
      expect(await getStartSlotGap(page)).toBe(16);
    });

    test('should place start padding on the start side without :dir() support', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30106',
      });

      await page.setContent(CONTENT, config);
      await emulateLegacySafari(page.locator('ion-item-divider'));

      expect(await getPadding(page)).toEqual({
        host: { left: '8px', right: '16px' },
        inner: { left: '12px', right: '4px' },
      });
      expect(await getStartSlotGap(page)).toBe(16);
    });
  });
});
