import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, emulateLegacySafari, test } from '@utils/test/playwright';

const CONTENT = `
  <ion-list-header>
    <ion-label>Label</ion-label>
  </ion-list-header>
`;

const getPadding = async (page: E2EPage) => {
  return page.locator('ion-list-header').evaluate((header: HTMLElement) => {
    const host = getComputedStyle(header);

    return { left: host.paddingLeft, right: host.paddingRight };
  });
};

/**
 * Each mode sets its own start padding.
 */
configs({ directions: ['rtl'] }).forEach(({ config, title }) => {
  test.describe(title('list-header: rtl padding'), () => {
    test('should place start padding on the start side', async ({ page }) => {
      await page.setContent(CONTENT, config);

      expect(await getPadding(page)).toEqual({ left: '0px', right: '16px' });
    });

    test('should place start padding on the start side without :dir() support', async ({ page }) => {
      test.info().annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/30106',
      });

      await page.setContent(CONTENT, config);
      await emulateLegacySafari(page.locator('ion-list-header'));

      expect(await getPadding(page)).toEqual({ left: '0px', right: '16px' });
    });
  });
});
