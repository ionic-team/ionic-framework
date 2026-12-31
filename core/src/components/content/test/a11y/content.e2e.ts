import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * Content does not have mode-specific styling
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ title, config }) => {
  test.describe(title('content: a11y'), () => {
    test('should have the main role', async ({ page }) => {
      await page.setContent(
        `
        <ion-content></ion-content>
      `,
        config
      );
      const content = page.locator('ion-content');

      await expect(content).toHaveAttribute('role', 'main');
    });

    test('should have no role in popover', async ({ page }) => {
      await page.setContent(
        `
        <ion-popover>
          <ion-content></ion-content>
        </ion-popover>
      `,
        config
      );

      const content = page.locator('ion-content');

      /**
       * Playwright can't do .not.toHaveAttribute() because a value is expected,
       * and toHaveAttribute can't accept a value of type null.
       */
      const role = await content.getAttribute('role');
      expect(role).toBeNull();
    });

    test('should allow for custom role', async ({ page }) => {
      await page.setContent(
        `
        <ion-content role="complementary"></ion-content>
      `,
        config
      );
      const content = page.locator('ion-content');

      await expect(content).toHaveAttribute('role', 'complementary');
    });

    test('should allow for custom role in popover', async ({ page }) => {
      await page.setContent(
        `
        <ion-popover>
          <ion-content role="complementary"></ion-content>
        </ion-popover>
      `,
        config
      );
      const content = page.locator('ion-content');

      await expect(content).toHaveAttribute('role', 'complementary');
    });
    test('should let the keyboard reach and scroll content that has nothing focusable', async ({ page, pageUtils }) => {
      await page.setContent(
        `
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport, with nothing focusable in it.</p>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      await pageUtils.pressKeys('Tab');
      await expect(scrollEl).toBeFocused();

      await pageUtils.pressKeys('PageDown');
      await expect.poll(() => scrollEl.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    });

    test('should add the scroll area to the tab order when only the fixed slot has something focusable', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-content>
          <button slot="fixed">Fixed</button>
          <p style="height: 2000px">Text taller than the viewport.</p>
        </ion-content>
      `,
        config
      );

      // The fixed slot is rendered outside the scroll element, so it does not help to scroll.
      const scrollEl = page.locator('ion-content [part="scroll"]');
      await expect(scrollEl).toHaveAttribute('tabindex', '0');
    });

    test('should add the scroll area to the tab order when the content grows taller than the viewport', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-content>
          <p>Short text.</p>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');
      await expect(scrollEl).not.toHaveAttribute('tabindex', '0');

      await page.locator('ion-content p').evaluate((paragraph) => {
        paragraph.style.height = '2000px';
      });

      await expect(scrollEl).toHaveAttribute('tabindex', '0');
    });

    test('should keep the scroll area out of the tab order when the content has something focusable', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport.</p>
          <button id="button">Button</button>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      // Let the first check run before asserting that nothing changed.
      await page.waitForChanges();
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });

    test('should keep the scroll area out of the tab order when the content has a link', async ({ page }) => {
      await page.setContent(
        `
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport.</p>
          <a href="#">Link</a>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      // Let the first check run before asserting that nothing changed.
      await page.waitForChanges();
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });

    test('should keep the scroll area out of the tab order when a control in the content takes focus inside a shadow root', async ({
      page,
    }) => {
      await page.setContent(
        `
        <script>
          customElements.define(
            'test-shadow-control',
            class extends HTMLElement {
              constructor() {
                super();
                const button = document.createElement('button');
                button.textContent = 'Control';
                this.attachShadow({ mode: 'open' }).appendChild(button);
              }
            }
          );
        </script>
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport.</p>
          <test-shadow-control></test-shadow-control>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      // Let the first check run before asserting that nothing changed.
      await page.waitForChanges();
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });

    test('should put the scroll area in the tab order when the only control is under visibility: hidden', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport.</p>
          <div style="visibility: hidden">
            <button>Hidden control</button>
          </div>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      await expect(scrollEl).toHaveAttribute('tabindex', '0');
    });

    test('should keep the scroll area out of the tab order when the content overflows by 2px or less', async ({
      page,
    }) => {
      await page.setContent(
        `
        <ion-content>
          <div id="content"></div>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      // An overflow this small is rounding, not content to scroll to.
      const scrollHeight = await scrollEl.evaluate((el) => el.clientHeight);
      await page.locator('#content').evaluate((content, height) => {
        content.style.height = `${height + 2}px`;
      }, scrollHeight);
      await expect.poll(() => scrollEl.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(2);

      // Let the check run before asserting that nothing changed.
      await page.waitForChanges();
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });

    test('should remove the scroll area from the tab order when something focusable is added', async ({ page }) => {
      await page.setContent(
        `
        <ion-content>
          <p style="height: 2000px">Text taller than the viewport.</p>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');
      await expect(scrollEl).toHaveAttribute('tabindex', '0');

      await page.locator('ion-content').evaluate((content) => {
        const button = document.createElement('button');
        button.textContent = 'Button';
        content.appendChild(button);
      });

      await expect(scrollEl).not.toHaveAttribute('tabindex', '0');
    });

    test('should keep the scroll area out of the tab order when the content does not overflow', async ({ page }) => {
      await page.setContent(
        `
        <ion-content>
          <p>Short text.</p>
        </ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      // Let the first check run before asserting that nothing changed.
      await page.waitForChanges();
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });

    test('should keep the scroll area out of the tab order when scrolling is disabled', async ({ page }) => {
      await page.setContent(
        `
        <ion-content scroll-y="false"></ion-content>
      `,
        config
      );

      const scrollEl = page.locator('ion-content [part="scroll"]');

      /**
       * Playwright can't do .not.toHaveAttribute() because a value is expected,
       * and toHaveAttribute can't accept a value of type null.
       */
      const tabindex = await scrollEl.getAttribute('tabindex');
      expect(tabindex).toBeNull();
    });
  });
});
