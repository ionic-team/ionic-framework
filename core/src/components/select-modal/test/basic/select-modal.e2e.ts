import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

import type { SelectModalOption } from '../../select-modal-interface';
import { SelectModalPage } from '../fixtures';

const options: SelectModalOption[] = [
  { value: 'apple', text: 'Apple', disabled: false, checked: false },
  { value: 'banana', text: 'Banana', disabled: false, checked: false },
];

const checkedOptions: SelectModalOption[] = [
  { value: 'apple', text: 'Apple', disabled: false, checked: true },
  { value: 'banana', text: 'Banana', disabled: false, checked: false },
];

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('select-modal: basic'), () => {
    test.beforeEach(({ browserName }) => {
      test.skip(browserName === 'webkit', 'ROU-5437');
    });

    test.describe('single selection', () => {
      let selectModalPage: SelectModalPage;

      test.beforeEach(async ({ page }) => {
        selectModalPage = new SelectModalPage(page);
      });

      test('clicking an unselected option should dismiss the modal', async () => {
        await selectModalPage.setup(config, options, false);

        await selectModalPage.clickOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      test('clicking a selected option should dismiss the modal', async () => {
        await selectModalPage.setup(config, checkedOptions, false);

        await selectModalPage.clickOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      test('pressing Space on an unselected option should dismiss the modal', async () => {
        await selectModalPage.setup(config, options, false);

        await selectModalPage.pressSpaceOnOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      test('pressing Space on a selected option should dismiss the modal', async ({ browserName }) => {
        test.skip(browserName === 'firefox', 'Same behavior as ROU-5437');

        await selectModalPage.setup(config, checkedOptions, false);

        await selectModalPage.pressSpaceOnOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      test('pressing Enter on an unselected option should dismiss the modal', async ({ page: _page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/30561',
        });

        await selectModalPage.setup(config, options, false);

        await selectModalPage.pressEnterOnOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      test('pressing Enter on a selected option should dismiss the modal', async ({ browserName }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/30561',
        });

        test.skip(browserName === 'firefox', 'Same behavior as ROU-5437');

        await selectModalPage.setup(config, checkedOptions, false);

        await selectModalPage.pressEnterOnOption('apple');
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      test('should be able to scroll to the last option', async ({ page: _page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'https://github.com/ionic-team/ionic-framework/issues/30139',
        });

        const manyOptions = Array.from({ length: 30 }, (_, i) => ({
          value: `option-${i}`,
          text: `Option ${i}`,
          disabled: false,
          checked: false,
        }));

        await selectModalPage.setup(config, manyOptions, false);

        const content = selectModalPage.selectModal.locator('ion-content');
        await content.evaluate((el: HTMLIonContentElement) => el.scrollToBottom());

        const lastOption = selectModalPage.selectModal.locator('ion-item').last();
        await expect(lastOption).toBeInViewport({ ratio: 1 });

        // A modal sized to its content should scroll the same way
        await selectModalPage.modal.evaluate((el: HTMLIonModalElement) => el.style.setProperty('--height', 'auto'));
        await expect(content).toHaveClass(/content-sizing/);
        await content.evaluate((el: HTMLIonContentElement) => el.scrollToBottom());
        await expect(lastOption).toBeInViewport({ ratio: 1 });
      });

      test('clicking the close button should dismiss the modal', async () => {
        await selectModalPage.setup(config, options, false);

        const closeButton = selectModalPage.modal.locator('ion-header ion-toolbar ion-button');
        await closeButton.click();
        await selectModalPage.ionModalDidDismiss.next();
        await expect(selectModalPage.modal).not.toBeVisible();
      });
    });
  });
});

/**
 * This behavior does not vary across directions.
 * The components used inside of `ion-select-modal`
 * do have RTL logic, but those are tested in their
 * respective component test files.
 */
configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('select-modal: rendering'), () => {
    let selectModalPage: SelectModalPage;

    test.beforeEach(async ({ page }) => {
      selectModalPage = new SelectModalPage(page);
    });
    test('should not have visual regressions with single selection', async () => {
      await selectModalPage.setup(config, checkedOptions, false);
      await selectModalPage.screenshot(screenshot, 'select-modal-diff');
    });
    test('should not have visual regressions with multiple selection', async () => {
      await selectModalPage.setup(config, checkedOptions, true);
      await selectModalPage.screenshot(screenshot, 'select-modal-multiple-diff');
    });
  });
});
