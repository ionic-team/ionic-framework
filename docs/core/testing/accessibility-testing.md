# Accessibility Testing

This page describes how Ionic Core tests screen reader behavior in Playwright with Guidepup.

## Table of Contents

- [Screen reader automation](#screen-reader-automation)
  - [Why only macOS](#why-only-macos)
  - [Configuration](#configuration)
  - [Running locally](#running-locally)
  - [Creating a screen reader test](#creating-a-screen-reader-test)

## Screen reader automation

[Guidepup](https://www.guidepup.dev/) drives VoiceOver on macOS from Playwright and records what it says. Use it only for behavior the accessibility tree can't show, such as live region announcements. Names, roles and states are cheaper to check with Playwright's [aria snapshots](https://playwright.dev/docs/aria-snapshots), which run in the main suite.

macOS VoiceOver stands in for VoiceOver on iOS, which can't be automated from Playwright. Ionic doesn't support desktop, so desktop screen readers such as NVDA are out of scope.

### Why only macOS

VoiceOver tests can only run on a Mac, locally or in CI:

- **VoiceOver is part of macOS.** It can't be installed on Windows or Linux.
- **Docker can't help.** Docker runs Linux containers, which have no VoiceOver. Apple's license only allows macOS to run on Apple hardware, so there is no macOS image to run in Docker. CI uses GitHub's macOS runners, which run on Apple hardware.
- **Guidepup controls VoiceOver through macOS itself.** It sends keystrokes and AppleScript commands to VoiceOver, which only exist on macOS.

Without a Mac, write the test and let CI run it. The `test-core-voiceover` job runs on every pull request, and on any branch with `gh workflow run build.yml --ref <branch>`. To see what VoiceOver said, download the run's `test-results-voiceover` artifact, unzip `TestResults-VoiceOver.zip` inside it, open `core/playwright-report/index.html`, and read the `voiceover-spoken-phrases` attachment on the test. For names, roles and states, write an [aria snapshot](https://playwright.dev/docs/aria-snapshots) instead, which runs anywhere, including Docker.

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
4. **Announcements**: wrap the action in `voiceOver.capture(action, { capture: true })`. Guidepup only records speech during its own commands, so it would otherwise miss an announcement that VoiceOver makes on its own. Tag the test with `{ tag: '@announcement' }` so it skips WebKit, which does not voice live regions. Put a button before the component so VoiceOver lands there instead of on the component. On the component itself, VoiceOver can reread it with its new description, and the test passes even when the announcement is broken.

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
