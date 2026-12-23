import { expect } from '@playwright/test';
import type { E2EPage } from '@utils/test/playwright';
import { configs, test } from '@utils/test/playwright';

/**
 * This does not test LTR vs. RTL layout.
 */
configs({ directions: ['ltr'] }).forEach(({ title, screenshot, config }) => {
  test.describe(title('footer: with tabs'), () => {
    test('should not have extra padding when near a tab bar', async ({ page }) => {
      await page.goto('/src/components/footer/test/with-tabs', config);

      const footer = page.locator('[tab="tab-one"] ion-footer');
      await expect(footer).toHaveScreenshot(screenshot(`footer-with-tabs`));
    });
  });
});

/**
 * This behavior does not vary across modes/directions.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('footer: tab bar changes'), () => {
    test.beforeEach(() => {
      test.info().annotations.push({
        type: 'issue',
        description: 'FW-8006',
      });
    });

    const setup = async (page: E2EPage, tabBarAttributes = 'slot="bottom"', tabsAttributes = '') => {
      await page.setContent(
        `
        <style>
          :root {
            --ion-safe-area-bottom: 40px;
          }
        </style>
        <ion-app>
          <ion-tabs ${tabsAttributes}>
            <ion-tab tab="tab-one">
              <ion-content></ion-content>
              <ion-footer>
                <ion-toolbar>
                  <ion-title>Footer</ion-title>
                </ion-toolbar>
              </ion-footer>
            </ion-tab>
            <ion-tab-bar ${tabBarAttributes}>
              <ion-tab-button tab="tab-one">
                <ion-label>Tab One</ion-label>
              </ion-tab-button>
            </ion-tab-bar>
          </ion-tabs>
        </ion-app>
      `,
        config
      );

      return page.locator('ion-footer ion-toolbar');
    };

    test('should pad the footer for the home indicator once the tab bar hides', async ({ page }) => {
      const toolbar = await setup(page);
      const tabBar = page.locator('ion-tab-bar');

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      await tabBar.evaluate((el: HTMLElement) => (el.style.display = 'none'));

      await expect(toolbar).toHaveCSS('padding-bottom', '40px');
    });

    test('should drop the home indicator padding once the tab bar shows again', async ({ page }) => {
      const toolbar = await setup(page, 'slot="bottom" style="display: none"');
      const tabBar = page.locator('ion-tab-bar');

      await expect(tabBar).toBeHidden();
      await expect(toolbar).toHaveCSS('padding-bottom', '40px');

      await tabBar.evaluate((el: HTMLElement) => (el.style.display = ''));

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');
    });

    test('should drop the home indicator padding when a tab bar is added', async ({ page }) => {
      const toolbar = await setup(page);
      const tabs = page.locator('ion-tabs');

      await tabs.evaluate((el: HTMLElement) => el.querySelector('ion-tab-bar')!.remove());
      await expect(toolbar).toHaveCSS('padding-bottom', '40px');

      await tabs.evaluate((el: HTMLElement) => {
        const tabBar = document.createElement('ion-tab-bar');
        tabBar.slot = 'bottom';
        tabBar.innerHTML = '<ion-tab-button tab="tab-one"><ion-label>Tab One</ion-label></ion-tab-button>';
        el.appendChild(tabBar);
      });

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');
    });

    test('should pad the footer for the home indicator when the tab bar is at the top', async ({ page }) => {
      const toolbar = await setup(page, 'slot="top"');

      await expect(toolbar).toHaveCSS('padding-bottom', '40px');
    });

    test('should pad the footer for the home indicator when the tab bar hides while the keyboard is open', async ({
      page,
    }) => {
      const toolbar = await setup(page);
      const tabBar = page.locator('ion-tab-bar');

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      await page.locator('ion-content').evaluate((el: HTMLElement) => {
        const input = document.createElement('input');
        el.appendChild(input);
        input.focus();
      });
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
      await expect(tabBar).toHaveClass(/tab-bar-hidden/);

      await tabBar.evaluate((el: HTMLElement) => (el.style.display = 'none'));
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillHide')));
      await expect(tabBar).not.toHaveClass(/tab-bar-hidden/);

      await expect(toolbar).toHaveCSS('padding-bottom', '40px');
    });

    test('should pad the footer for the home indicator when the tab bar is left with tab-bar-hidden', async ({
      page,
    }) => {
      const toolbar = await setup(page);
      const tabBar = page.locator('ion-tab-bar');

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      /**
       * The tab bar hides itself with this class while the keyboard is
       * open. Adding it here simulates the class staying on after close.
       */
      await tabBar.evaluate((el: HTMLElement) => el.classList.add('tab-bar-hidden'));

      await expect(toolbar).toHaveCSS('padding-bottom', '40px');
    });

    test('should not pad a footer added while the keyboard is open until the keyboard closes', async ({ page }) => {
      await setup(page);
      const tabBar = page.locator('ion-tab-bar');

      await page.locator('ion-content').evaluate((el: HTMLElement) => {
        const input = document.createElement('input');
        el.appendChild(input);
        input.focus();
      });
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
      await expect(tabBar).toHaveClass(/tab-bar-hidden/);

      await page.locator('ion-tab').evaluate((el: HTMLElement) => {
        el.insertAdjacentHTML(
          'beforeend',
          '<ion-footer id="added-footer"><ion-toolbar><ion-title>Added</ion-title></ion-toolbar></ion-footer>'
        );
      });
      const addedFooter = page.locator('#added-footer');
      await page.waitForChanges();

      await expect(addedFooter).toHaveClass(/hydrated/);
      await expect(addedFooter).not.toHaveClass(/footer-toolbar-padding/);

      /**
       * Skip keyboardWillHide so the tab bar keeps its keyboard class.
       * The input keeps focus, like with a hardware keyboard.
       */
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardDidHide')));

      await expect(tabBar).toHaveClass(/tab-bar-hidden/);
      await expect(page.locator('ion-content input')).toBeFocused();
      await expect(addedFooter).toHaveClass(/footer-toolbar-padding/);
    });

    test('should pad the footer for the home indicator when the keyboard closes with the input focused and the tab bar left with tab-bar-hidden', async ({
      page,
    }) => {
      const toolbar = await setup(page);
      const tabBar = page.locator('ion-tab-bar');

      await page.locator('ion-content').evaluate((el: HTMLElement) => {
        const input = document.createElement('input');
        el.appendChild(input);
        input.focus();
      });
      await page.evaluate(() => window.dispatchEvent(new Event('keyboardWillShow')));
      await expect(tabBar).toHaveClass(/tab-bar-hidden/);
      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      /**
       * Re-add the class whenever the tab bar drops it, so it stays
       * stuck after the keyboard closes. The input keeps focus.
       */
      await tabBar.evaluate((el: HTMLElement) => {
        new MutationObserver(() => {
          if (!el.classList.contains('tab-bar-hidden')) {
            el.classList.add('tab-bar-hidden');
          }
        }).observe(el, { attributes: true, attributeFilter: ['class'] });
        window.dispatchEvent(new Event('keyboardWillHide'));
      });

      await expect(page.locator('ion-content input')).toBeFocused();
      await expect(toolbar).toHaveCSS('padding-bottom', '40px');
    });

    test('should not pad the footer while the tabs view starts hidden', async ({ page }) => {
      await setup(page, 'slot="bottom"', 'style="display: none"');
      const footer = page.locator('ion-footer');

      await page.waitForChanges();

      /**
       * WebKit reports computed styles oddly on hidden elements, so
       * check the class.
       */
      await expect(footer).toHaveClass(/hydrated/);
      await expect(footer).not.toHaveClass(/footer-toolbar-padding/);
    });

    test('should keep the footer padding unchanged while the whole tabs view is hidden', async ({ page }) => {
      const toolbar = await setup(page);
      const tabs = page.locator('ion-tabs');

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      await tabs.evaluate((el: HTMLElement) => (el.style.display = 'none'));
      await page.waitForChanges();

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');

      await tabs.evaluate((el: HTMLElement) => (el.style.display = ''));
      await page.waitForChanges();

      await expect(toolbar).toHaveCSS('padding-bottom', '0px');
    });
  });
});
