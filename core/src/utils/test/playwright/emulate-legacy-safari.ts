import type { Locator } from '@playwright/test';

/**
 * Safari / WKWebView 15 to 16.3 cannot parse `:dir()`, and no WebKit build
 * supports `:host-context()`, so those rules are dropped when a component's
 * shadow styles are parsed. Playwright's WebKit is a modern build, so this
 * removes the same rules by hand from the shadow root of every element the
 * locator matches, to emulate those versions.
 */
export const emulateLegacySafari = async (locator: Locator) => {
  await locator.evaluateAll((elements: HTMLElement[]) => {
    /**
     * Without a match nothing is emulated, and the test would pass
     * on the `:dir()` override alone.
     */
    if (elements.length === 0) {
      throw new Error('emulateLegacySafari: the locator matched no elements');
    }

    elements.forEach((el) => {
      const shadowRoot = el.shadowRoot!;
      const styleEls = Array.from(shadowRoot.querySelectorAll('style'));
      const sources = [...shadowRoot.adoptedStyleSheets, ...styleEls.map((styleEl) => styleEl.sheet!)];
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

      styleEls.forEach((styleEl) => styleEl.remove());
      shadowRoot.adoptedStyleSheets = [sheet];
    });
  });
};
