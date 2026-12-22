import { test, expect, type Page } from '@playwright/test';

import { ionPageVisible, settledLifecycleEvents, withTestingMode } from './utils/test-utils';

/**
 * An app can mount its whole route table as one Ionic view: a single root splat route whose
 * element is a plain <Routes>. Every navigation then swaps the IonPage inside the same view
 * item, and each new IonPage mounts invisible until the outlet reveals it.
 *
 * https://github.com/ionic-team/ionic-framework/issues/31525
 */

const pageEl = (page: Page, name: string) => page.locator(`div.ion-page[data-pageid="root-single-view-${name}"]`);
const pageButton = (page: Page, from: string, buttonId: string) => pageEl(page, from).locator(`#${buttonId}`);

test.describe('root single view', () => {
  test('should reveal the page after successive root navigations', async ({ page }, testInfo) => {
    testInfo.annotations.push({
      type: 'issue',
      description: 'https://github.com/ionic-team/ionic-framework/issues/31525',
    });

    await page.goto(withTestingMode('/root-single-view/a'));
    await ionPageVisible(page, 'root-single-view-a');
    await expect(pageEl(page, 'a')).toHaveAttribute('data-splat', '/*');

    // The first root navigation used to work; every one after it left the page invisible.
    await pageButton(page, 'a', 'root-to-b').click();
    await ionPageVisible(page, 'root-single-view-b');

    await pageButton(page, 'b', 'root-to-c').click();
    await ionPageVisible(page, 'root-single-view-c');

    await pageButton(page, 'c', 'root-to-a').click();
    await ionPageVisible(page, 'root-single-view-a');
  });

  // Each swap mounts a new IonPage in the same view. It must get its enter events exactly once,
  // and its back button must follow the navigation being committed, not the one before it.
  // "/*" and a bare "*" take different paths through the outlet, so both spellings run.
  for (const splat of ['/*', '*']) {
    test(`should keep the back button and enter events in sync with history ("${splat}")`, async ({
      page,
    }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31525',
      });

      const entered = (name: string) => [`${name}:willEnter`, `${name}:didEnter`];
      // The events arrive just after the page shows, so wait for them before leaving it.
      const expectEntered = async (name: string, canGoBack: boolean) => {
        await ionPageVisible(page, `root-single-view-${name}`);
        await expect
          .poll(() => page.evaluate(() => ((window as any).lifecycleEvents ?? []).slice(-2)))
          .toEqual(entered(name));
        if (canGoBack) {
          await expect(pageEl(page, name)).toHaveClass(/can-go-back/);
        } else {
          await expect(pageEl(page, name)).not.toHaveClass(/can-go-back/);
        }
      };

      await page.goto(withTestingMode(`/root-single-view/a${splat === '*' ? '?splat=bare' : ''}`));
      await expectEntered('a', false);
      // The query param is the only thing selecting the bare spelling, and navigation drops it.
      await expect(pageEl(page, 'a')).toHaveAttribute('data-splat', splat);

      await pageButton(page, 'a', 'push-to-b').click();
      await expectEntered('b', true);

      await pageButton(page, 'b', 'push-to-c').click();
      await expectEntered('c', true);

      await page.goBack();
      await expectEntered('b', true);

      await page.goForward();
      await expectEntered('c', true);

      await pageButton(page, 'c', 'root-to-a').click();
      await expectEntered('a', false);

      // One more navigation, so a late second dispatch for the root navigation lands before the check.
      await pageButton(page, 'a', 'push-to-b').click();
      await expectEntered('b', true);

      expect(await settledLifecycleEvents(page)).toEqual([
        ...entered('a'),
        ...entered('b'),
        ...entered('c'),
        ...entered('b'),
        ...entered('c'),
        ...entered('a'),
        ...entered('b'),
      ]);
    });
  }
});
