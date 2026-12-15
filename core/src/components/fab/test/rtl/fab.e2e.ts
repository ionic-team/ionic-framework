import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, emulateLegacySafari, test } from '@utils/test/playwright';

const CONTENT = `
  <ion-content>
    <ion-fab vertical="top" horizontal="start" id="start">
      <ion-fab-button></ion-fab-button>
    </ion-fab>
    <ion-fab vertical="bottom" horizontal="end" id="end">
      <ion-fab-button></ion-fab-button>
    </ion-fab>
  </ion-content>
`;

/**
 * Distance between each fab and the left and right edges of the content.
 */
const getGaps = async (page: E2EPage, id: string) => {
  const contentBox = (await page.locator('ion-content').boundingBox())!;
  const fabBox = (await page.locator(`ion-fab#${id}`).boundingBox())!;

  return {
    left: Math.round(fabBox.x - contentBox.x),
    right: Math.round(contentBox.x + contentBox.width - (fabBox.x + fabBox.width)),
  };
};

/**
 * This behavior does not vary across modes.
 */
configs({ modes: ['ios'], directions: ['rtl'] }).forEach(({ config, title }) => {
  test.describe(title('fab: rtl position'), () => {
    test('should place a start fab on the right', async ({ page }) => {
      await page.setContent(CONTENT, config);

      expect((await getGaps(page, 'start')).right).toBe(10);
      expect((await getGaps(page, 'end')).left).toBe(10);
    });

    test('should place a start fab on the right without :dir() support', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30106',
      });

      await page.setContent(CONTENT, config);
      await emulateLegacySafari(page.locator('ion-fab'));

      expect((await getGaps(page, 'start')).right).toBe(10);
      expect((await getGaps(page, 'end')).left).toBe(10);
    });
  });
});
