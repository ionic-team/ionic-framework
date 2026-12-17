import type { Locator } from '@playwright/test';

/**
 * Safari / WKWebView 15 to 16.3 cannot parse `:dir()`, and no WebKit build
 * supports `:host-context()`, so those rules are dropped when a component's
 * shadow styles are parsed. Playwright's WebKit is a modern build, so this
 * removes the same rules by hand from the shadow root of every element the
 * locator matches, to emulate those versions.
 *
 * The emulation itself lives in `scripts/testing/emulate-legacy-safari.js`,
 * which the `test/rtl` pages load too, so the two can't drift apart.
 */
export const emulateLegacySafari = async (locator: Locator) => {
  await locator.page().addScriptTag({ url: '/scripts/testing/emulate-legacy-safari.js' });

  await locator.evaluateAll((elements: HTMLElement[]) => {
    /**
     * Without a match nothing is emulated, and the test would pass
     * on the `:dir()` override alone.
     */
    if (elements.length === 0) {
      throw new Error('emulateLegacySafari: the locator matched no elements');
    }

    elements.forEach((el) => {
      if (!(window as any).emulateLegacySafari(el)) {
        throw new Error('emulateLegacySafari: this browser has no constructable stylesheets');
      }
    });
  });
};
