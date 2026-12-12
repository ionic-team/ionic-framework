# Accessibility Testing

This page describes how Ionic Core tests accessibility in Playwright: rule violations with Axe, the accessibility tree with aria snapshots, and screen reader behavior with Guidepup.

## Table of Contents

- [Overview](#overview)
- [Axe violations](#axe-violations)
  - [Creating a test](#creating-a-test)
  - [Disabling rules](#disabling-rules)
- [Accessibility tree](#accessibility-tree)
- [Screen reader automation](#screen-reader-automation)
  - [Why only macOS](#why-only-macos)
  - [Configuration](#configuration)
  - [Running locally](#running-locally)
  - [Creating a screen reader test](#creating-a-screen-reader-test)

## Overview

Core accessibility tests use three complementary approaches:

1. **Axe violations** (`@axe-core/playwright`): automated checks for common accessibility issues.
2. **Accessibility tree** (Playwright aria snapshots): assertions on the names, roles and states exposed to assistive technology.
3. **Screen reader automation** (Guidepup): VoiceOver tests for behavior the accessibility tree can't show, such as live region announcements.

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

## Screen reader automation

[Guidepup](https://www.guidepup.dev/) drives VoiceOver on macOS from Playwright and records what it says. Use it only for behavior the accessibility tree can't show, such as live region announcements. Names, roles and states are cheaper to check with [aria snapshots](#accessibility-tree), which run in the main suite.

macOS VoiceOver stands in for VoiceOver on iOS, which can't be automated from Playwright. Ionic doesn't support desktop, so desktop screen readers such as NVDA are out of scope.

### Why only macOS

VoiceOver tests can only run on a Mac, locally or in CI:

- **VoiceOver is part of macOS.** It can't be installed on Windows or Linux.
- **Docker can't help.** Docker runs Linux containers, which have no VoiceOver. Apple's license only allows macOS to run on Apple hardware, so there is no macOS image to run in Docker. CI uses GitHub's macOS runners, which run on Apple hardware.
- **Guidepup controls VoiceOver through macOS itself.** It sends keystrokes and AppleScript commands to VoiceOver, which only exist on macOS.

Without a Mac, write the test and let CI run it. The `test-core-voiceover` job runs on every pull request, and on any branch with `gh workflow run build.yml --ref <branch>`. To see what VoiceOver said, download the run's `test-results-voiceover` artifact, unzip `TestResults-VoiceOver.zip` inside it, open `core/playwright-report/index.html`, and read the `voiceover-spoken-phrases` attachment on the test. For names, roles and states, write an [aria snapshot](#accessibility-tree) instead, which runs anywhere, including Docker.

### Configuration

- Files named `*.voiceover.e2e.ts` run only from [`playwright.voiceover.config.ts`](/core/playwright.voiceover.config.ts). The main config ignores them, so they never run in Docker.
- The VoiceOver config runs a single headed worker with a 5 minute timeout, because only one VoiceOver can run at a time.
- Each test runs in Chromium and WebKit. Playwright can't drive the Safari app, so WebKit is the closest match to VoiceOver in Safari. Playwright's WebKit does not voice live regions, so tests tagged `@announcement` run in Chromium only.
- CI runs these tests in the `test-core-voiceover` job on a macOS runner.

### Running locally

> [!IMPORTANT]
> VoiceOver tests need a Mac and broad permissions for the app that runs them. macOS checks the app that owns the terminal, not the shell: Terminal.app, or VS Code when using its integrated terminal. Grant the permissions below to each app you run the tests from. To confirm which app a terminal belongs to, run `echo $__CFBundleIdentifier` in it.

One-time setup:

1. In **System Settings > Privacy & Security**, add the terminal app to **Full Disk Access** and **Accessibility**, then quit and reopen it. Full Disk Access lets Guidepup write VoiceOver's settings. Accessibility lets it send keystrokes to VoiceOver. On macOS 27, the Accessibility page is titled **Device Control and Data Access**. These commands open each page directly:

   ```bash
   open "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Privacy_AllFiles"
   open "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Privacy_Accessibility"
   ```

2. From `core`, run:

   ```bash
   npx --yes @guidepup/setup@0.30.0 setup --macos-ignore-tcc-db
   npx --yes @guidepup/setup@0.30.0 install
   ```

   `setup` configures VoiceOver for automation. `--macos-ignore-tcc-db` skips editing the macOS privacy database, which System Integrity Protection blocks, since step 1 grants those permissions by hand. `install` downloads the VoiceOver settings that the installed `@guidepup/guidepup` version expects. Keep the version in sync with the [`test-core-voiceover` action](/.github/workflows/actions/test-core-voiceover/action.yml).

Run `install` again after `@guidepup/guidepup` is updated, or when a run fails with "Failed to mount Guidepup preferences".

To run the tests:

```bash
npm run test.e2e.voiceover
```

VoiceOver speaks and takes over the keyboard while the tests run, so don't type. On the first run, macOS asks whether the terminal app can control VoiceOver, Google Chrome for Testing, Playwright (the WebKit browser) and System Events. Allow each one. VoiceOver talks over the prompts, so watch for them.

| Error | Fix |
| ----- | --- |
| `VoiceOver cannot be started` | The terminal app is missing Full Disk Access, or wasn't reopened after it was granted. |
| `Unable to send keys` with `osascript is not allowed to send keystrokes` | The terminal app is missing Accessibility. If it's already listed, turn it off and on again, then reopen the app. |
| `Unable to send keys` with `Not authorized to send Apple events to System Events` | Under **Automation**, allow the terminal app to control System Events. If it's already allowed or isn't listed, run `tccutil reset AppleEvents $__CFBundleIdentifier` from that terminal and allow each prompt on the next run. |
| `Unable to activate application by ID` with `AppleEvent timed out` | Under **Automation**, allow the terminal app to control Google Chrome for Testing, or Playwright for WebKit tests. |
| VoiceOver keeps running after a run | Run `killall VoiceOver`. |

### Creating a screen reader test

1. **Path**: put the test in the component's `test/a11y/` folder and name it `<component>.voiceover.e2e.ts`. The suffix is what keeps it out of the main suite.
2. **Imports**: import `test` from `@utils/test/playwright/voiceover`, which adds Guidepup's `voiceOver` fixture to the Ionic fixtures. Import `configs` from `@utils/test/playwright` as usual.
3. **Flow**: `page.setContent` and `page.goto` move VoiceOver into the page and onto its first element, so the test can act right after either one. Tests don't call `voiceOver.navigateToWebContent()` directly: on its own it leaves VoiceOver on a marker that Guidepup removes, and VoiceOver then re-announces the page while the test acts, which drowns out announcements.
   Give the page content for VoiceOver to land on, such as a button. A page with only an overlay that hasn't been presented counts as empty, and VoiceOver in CI then doesn't voice announcements.
4. **Announcements**: wrap the action in `voiceOver.capture(action, { capture: true })`. Guidepup only records speech during its own commands, so it would otherwise miss an announcement that VoiceOver makes on its own. Tag the test with `{ tag: '@announcement' }` so it skips WebKit, which does not voice live regions. Put a button, such as `<button>Back</button>`, before the component so VoiceOver lands there instead of on the component. On the component itself, VoiceOver can reread it with its new description, and the test passes even when the announcement is broken. Check where VoiceOver starts with `expect(await voiceOver.lastSpokenPhrase()).toMatch(/back/i)`, so the test fails if it lands on the component instead.

Run a single mode and direction unless the behavior depends on them, since each test starts VoiceOver.

```ts
import { expect } from '@playwright/test';
import { configs } from '@utils/test/playwright';
import { test } from '@utils/test/playwright/voiceover';

configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('toast: voiceover'), () => {
    test('should announce the message when presented', { tag: '@announcement' }, async ({ page, voiceOver }) => {
      await page.setContent(
        `
        <main>
          <button>Save</button>
        </main>
        <ion-toast message="Your settings have been saved."></ion-toast>
      `,
        config
      );

      const toast = page.locator('ion-toast');
      const { spokenPhrase } = await voiceOver.capture(
        () => toast.evaluate((el: HTMLIonToastElement) => el.present()),
        { capture: true }
      );

      expect(spokenPhrase).toMatch(/your settings have been saved/i);
    });
  });
});
```

For the full test, refer to [Toast](/core/src/components/toast/test/a11y/toast.voiceover.e2e.ts).
