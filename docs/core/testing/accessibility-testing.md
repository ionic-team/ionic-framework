# Accessibility Testing

This page describes how Ionic Core tests accessibility in Playwright: rule violations with Axe, and the accessibility tree with aria snapshots.

## Table of Contents

- [Overview](#overview)
- [Axe violations](#axe-violations)
  - [Creating a test](#creating-a-test)
  - [Disabling rules](#disabling-rules)
- [Accessibility tree](#accessibility-tree)

## Overview

Core accessibility tests use two complementary approaches:

1. **Axe violations** (`@axe-core/playwright`): automated checks for common accessibility issues.
2. **Accessibility tree** (Playwright aria snapshots): assertions on the names, roles and states exposed to assistive technology.

## Axe violations

[Axe](https://github.com/dequelabs/axe-core) evaluates the rendered page against a comprehensive set of accessibility rules, returning violations and related findings. It provides a fast, reliable way to catch issues that are difficult or time-consuming to identify through manual testing or screen reader checks alone.

Common rules flag issues such as insufficient color contrast, missing or ambiguous accessible names on buttons and inputs, images without alternative text, and keyboard accessibility problems (e.g., focus traps or controls that should be focusable but aren't). Axe also detects structural issues, like content outside of landmarks or skipped heading levels.

The exact checks depend on the rule set in use, and you can customize coverage by enabling specific tags or disabling rules per test.

### Creating a test

Import `AxeBuilder` from `@axe-core/playwright` and call `analyze()` on the page. No extra Playwright config is required for Axe violation tests.

```ts
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

configs().forEach(({ config, title }) => {
  test.describe(title('badge: a11y'), () => {
    test('should not have accessibility violations', async ({ page }) => {
      /**
       * All page content should be contained by landmarks (main, nav, etc.)
       * By containing the badge in a main element, we can avoid this violation.
       */
      await page.setContent(
        `
        <main>
          <ion-badge>123</ion-badge>
        </main>
      `,
        config
      );

      const results = await new AxeBuilder({ page }).analyze();

      expect(results.violations).toEqual([]);
    });
  });
});
```

### Disabling rules

You can turn off specific Axe rules when a violation is a false positive or intentionally ignored for that test. In this example, `scrollable-region-focusable` is disabled because the fixture omits `ion-app`, which normally supplies the focus behavior the rule expects:

```ts
/**
 * Disable the 'scrollable-region-focusable' rule because this test
 * is missing the required `ion-app` wrapper component. The `ion-app`
 * wrapper provides the necessary focus management that allows the
 * menu content to be focusable.
 */
const results = await new AxeBuilder({ page }).disableRules('scrollable-region-focusable').analyze();
expect(results.violations).toEqual([]);
```

> [!TIP]
> For more Playwright-focused accessibility testing APIs and ideas, see [Playwright Accessibility Testing](https://playwright.dev/docs/accessibility-testing).

## Accessibility tree

Use [`toMatchAriaSnapshot`](https://playwright.dev/docs/aria-snapshots) to check the names, roles and states that a screen reader receives. These tests run in the main suite in every browser. Playwright computes the snapshot itself, so it shows what the page exposes, not how a specific browser or screen reader reads it.

Use `- /children: equal` when the test checks what is exposed, such as elements that should be hidden. Without it, the snapshot still passes when the page exposes extra elements, such as a separator. It only applies to direct children; use `deep-equal` to check every level. Leave it off when the test only checks one element's name, role or state, so unrelated content changes don't break it.

A state left out of the snapshot matches any value, so `- checkbox "Unchecked"` also passes when the checkbox is checked. When the test is about a state, write its false value too, such as `[checked=false]` or `[expanded=false]`.

```ts
await expect(page.locator('ion-breadcrumbs')).toMatchAriaSnapshot(`
  - /children: equal
  - link "Home"
  - button "Show more breadcrumbs"
  - text: 35 mm
`);
```

For a full example, refer to [Breadcrumbs](/core/src/components/breadcrumbs/test/a11y/breadcrumbs.e2e.ts).

Snapshots don't include descriptions, such as the helper or error text a form control points to with `aria-describedby`. Check those with [`toHaveAccessibleDescription`](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-accessible-description), which fails when the description doesn't resolve, not only when the attribute is missing:

```ts
await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Helper text');
```

For a full example, refer to [Input](/core/src/components/input/test/a11y/input.e2e.ts).

### Updating snapshots

Aria snapshots are written inline in the test file, so the screenshot update scripts and the CI update job don't change them. Under `--update-snapshots`, which those scripts pass, a failing aria snapshot is reported as passing and its received tree is written to `test-results/rebaselines.patch` instead.

To update a snapshot, run its test with `--update-snapshots`, review the patch and apply it by hand. The patch drops `/children` lines and states written by hand, such as `[expanded=false]`, so keep those.

When a snapshot records a known bug, add a `TODO` with the ticket key above the assertion, so the fix updates the snapshot on purpose.
