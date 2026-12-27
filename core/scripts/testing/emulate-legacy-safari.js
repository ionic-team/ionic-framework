/**
 * Emulates Safari / WKWebView 15 to 16.3 on a single element.
 *
 * Those versions cannot parse `:dir()`, and no WebKit build supports
 * `:host-context()`, so those rules are dropped when a component's
 * shadow styles are parsed. This replaces the element's shadow styles
 * with a copy that has every such rule removed, so only that instance
 * is affected.
 *
 * Shared by the `test/rtl` pages and the `emulateLegacySafari`
 * Playwright helper, so the copies can't drift apart.
 *
 * Safari before 16.4 has no constructable stylesheets, so it cannot
 * run the emulation. It is a legacy browser itself, so the element is
 * left as is there and shows its real behavior.
 *
 * Returns `true` if the emulation was applied.
 */
window.emulateLegacySafari = function (el) {
  if (!('adoptedStyleSheets' in Document.prototype)) {
    return false;
  }

  const shadowRoot = el.shadowRoot;
  const styleEls = Array.from(shadowRoot.querySelectorAll('style'));
  const sources = [...shadowRoot.adoptedStyleSheets, ...styleEls.map((styleEl) => styleEl.sheet)];
  const text = sources
    .map((sheet) =>
      Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n')
    )
    .join('\n');

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(text);

  const dropDirRules = (list) => {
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

  return true;
};
