import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['ios'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('tab-bar: keyboard'), () => {
    test.beforeEach(async ({ page }) => {
      await page.setContent(
        `
        <ion-input label="Name"></ion-input>
        <button id="button">Button</button>
        <input id="checkbox" type="checkbox" />
        <textarea id="textarea"></textarea>
        <div id="contenteditable" contenteditable="true">Edit me</div>
        <select id="select"><option>One</option></select>
        <input id="date" type="date" />
        <iframe id="iframe" srcdoc="<p>Editor</p>"></iframe>

        <ion-tab-bar slot="bottom" selected-tab="1">
          <ion-tab-button tab="1">
            <ion-label>Recents</ion-label>
          </ion-tab-button>
          <ion-tab-button tab="2">
            <ion-label>Favorites</ion-label>
          </ion-tab-button>
        </ion-tab-bar>
      `,
        config
      );
    });

    test('should stay visible when the keyboard shows with nothing focused', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'FW-8005',
      });

      const tabBar = page.locator('ion-tab-bar');

      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
      await page.waitForChanges();

      await expect(tabBar).not.toHaveClass(/tab-bar-hidden/);
      await expect(tabBar).not.toHaveAttribute('aria-hidden', 'true');
    });

    test('should hide when the keyboard shows with an input focused', async ({ page }) => {
      const tabBar = page.locator('ion-tab-bar');

      await page.locator('ion-input input').focus();
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));

      await expect(tabBar).toHaveClass(/tab-bar-hidden/);
      await expect(tabBar).toHaveAttribute('aria-hidden', 'true');
    });

    ['#button', '#checkbox'].forEach((selector) => {
      test(`should stay visible when the keyboard shows with ${selector} focused`, async ({ page }, testInfo) => {
        testInfo.annotations.push({
          type: 'issue',
          description: 'FW-8005',
        });

        const tabBar = page.locator('ion-tab-bar');

        await page.locator(selector).focus();
        await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
        await page.waitForChanges();

        await expect(tabBar).not.toHaveClass(/tab-bar-hidden/);
      });
    });

    ['#textarea', '#contenteditable', '#select', '#date', '#iframe'].forEach((selector) => {
      test(`should hide when the keyboard shows with ${selector} focused`, async ({ page }) => {
        const tabBar = page.locator('ion-tab-bar');

        await page.locator(selector).focus();
        await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));

        await expect(tabBar).toHaveClass(/tab-bar-hidden/);
      });
    });

    test('should hide when the keyboard shows with an input in a shadow root focused', async ({ page }) => {
      const tabBar = page.locator('ion-tab-bar');

      await page.evaluate(() => {
        const host = document.createElement('div');
        host.attachShadow({ mode: 'open' }).innerHTML = '<input id="shadow-input" />';
        document.body.appendChild(host);
      });

      await page.locator('#shadow-input').focus();
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));

      await expect(tabBar).toHaveClass(/tab-bar-hidden/);
    });
  });
});
