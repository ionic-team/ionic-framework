import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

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

/**
 * Safari / WKWebView 15 to 16.3 cannot parse `:dir()`, and no WebKit build
 * supports `:host-context()`, so those rules are dropped when the item's
 * shadow styles are parsed. Playwright's WebKit is a modern build, so this
 * removes the same rules by hand to emulate those versions.
 */
const emulateLegacySafari = async (page: E2EPage) => {
  await page.locator('ion-item').evaluate((item: HTMLElement) => {
    const shadowRoot = item.shadowRoot!;
    const styleEls = Array.from(shadowRoot.querySelectorAll('style'));
    const sources = [...shadowRoot.adoptedStyleSheets, ...styleEls.map((el) => el.sheet!)];
    const text = sources
      .map((sheet) =>
        Array.from(sheet.cssRules)
          .map((rule) => rule.cssText)
          .join('\n')
      )
      .join('\n');

    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);

    const dropDirRules = (list: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = list.cssRules.length - 1; i >= 0; i--) {
        const rule = list.cssRules[i];
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes(':dir(')) {
          list.deleteRule(i);
        } else if (rule instanceof CSSStyleRule && /:dir\(|:host-context\(/.test(rule.selectorText)) {
          list.deleteRule(i);
        } else if (rule instanceof CSSGroupingRule) {
          dropDirRules(rule);
        }
      }
    };
    dropDirRules(sheet);

    styleEls.forEach((el) => el.remove());
    shadowRoot.adoptedStyleSheets = [sheet];
  });
};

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
      await emulateLegacySafari(page);

      const padding = await getPadding(page);
      const gap = await getStartSlotGap(page);

      expect(padding.native).toEqual({ left: '8px', right: '16px' });
      expect(padding.inner).toEqual({ left: '12px', right: '4px' });
      expect(gap).toBe(16);
    });
  });
});
