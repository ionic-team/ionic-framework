import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';
import type { E2ELocator } from '@utils/test/playwright';

configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('focus controller: generic components'), () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/src/utils/focus-controller/test/generic', config);
    });
    test('should focus heading', async ({ page }) => {
      const goToPageOneButton = page.locator('page-root button.page-one');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');

      // Focus heading on Page One
      await goToPageOneButton.click();
      await ionNavDidChange.next();

      const pageOneTitle = page.locator('page-one h1');
      await expect(pageOneTitle).toBeFocused();
    });

    test('should focus banner', async ({ page }) => {
      const goToPageThreeButton = page.locator('page-root button.page-three');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');

      const pageThreeHeader = page.locator('page-three header');
      await goToPageThreeButton.click();
      await ionNavDidChange.next();

      await expect(pageThreeHeader).toBeFocused();
    });

    test('should focus content', async ({ page }) => {
      const goToPageTwoButton = page.locator('page-root button.page-two');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');
      const pageTwoContent = page.locator('page-two main');

      await goToPageTwoButton.click();
      await ionNavDidChange.next();

      await expect(pageTwoContent).toBeFocused();
    });

    test('should return focus when going back', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'Desktop Safari does not consider buttons to be focusable');

      const goToPageOneButton = page.locator('page-root button.page-one');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');
      const pageOneBackButton = page.locator('page-one ion-back-button');

      await goToPageOneButton.click();
      await ionNavDidChange.next();

      await pageOneBackButton.click();
      await ionNavDidChange.next();

      await expect(goToPageOneButton).toBeFocused();
    });

    test('should return focus to the most recently focused element when going back', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'Desktop Safari does not consider buttons to be focusable');

      const goToPageOneButton = page.locator('page-root button.page-one');
      const goToPageThreeButton = page.locator('page-root button.page-three');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');

      await goToPageOneButton.click();
      await ionNavDidChange.next();
      await page.locator('page-one ion-back-button').click();
      await ionNavDidChange.next();

      await goToPageThreeButton.click();
      await ionNavDidChange.next();
      await page.locator('page-three ion-back-button').click();
      await ionNavDidChange.next();

      await expect(goToPageThreeButton).toBeFocused();
    });

    test('should keep the last focused element when leaving the view from outside of it', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', 'Desktop Safari does not consider buttons to be focusable');

      const goToPageOneButton = page.locator('page-root button.page-one');
      const nav = page.locator('ion-nav') as E2ELocator;
      const ionNavDidChange = await (nav as any).spyOnEvent('ionNavDidChange');

      await goToPageOneButton.click();
      await ionNavDidChange.next();
      await page.locator('page-one ion-back-button').click();
      await ionNavDidChange.next();

      // Focus is outside of the root view when it is left, so its mark from the previous visit stays.
      await page.locator('button.outside-nav').click();
      await ionNavDidChange.next();
      await page.locator('page-one ion-back-button').click();
      await ionNavDidChange.next();

      await expect(goToPageOneButton).toBeFocused();
    });
  });
});
