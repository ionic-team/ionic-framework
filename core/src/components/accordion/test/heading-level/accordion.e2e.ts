import { expect } from '@playwright/test';
import { configs, test } from '@utils/test/playwright';

/**
 * This behavior does not vary across modes or directions.
 * These tests query the accessibility tree, which requires a browser.
 */
configs({ modes: ['md'], directions: ['ltr'] }).forEach(({ config, title }) => {
  test.describe(title('accordion: heading level'), () => {
    test('should expose the header as a heading containing the toggle button', async ({ page }, testInfo) => {
      testInfo.annotations.push({
        type: 'issue',
        description: 'https://github.com/ionic-team/ionic-framework/issues/31621',
      });

      await page.setContent(
        `
        <ion-accordion-group heading-level="3">
          <ion-accordion value="first">
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
          <ion-accordion value="second">
            <ion-item slot="header">
              <ion-label>Second</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      const headings = page.getByRole('heading', { level: 3 });
      await expect(headings).toHaveCount(2);

      /**
       * The heading takes its accessible name from its contents, so a
       * matching name confirms the slotted item and its button render
       * inside of the heading.
       */
      await expect(headings.nth(0)).toHaveAccessibleName('First');
      await expect(headings.nth(1)).toHaveAccessibleName('Second');

      await expect(page.getByRole('button', { name: 'First', expanded: false })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Second', expanded: false })).toBeVisible();
    });

    test('should toggle the accordion from the keyboard when the header is a heading', async ({
      page,
      browserName,
    }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="3">
          <ion-accordion value="first">
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      const tabKey = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      const header = page.locator('ion-accordion ion-item[slot="header"]');

      await page.keyboard.press(tabKey);
      await expect(header).toBeFocused();

      await page.keyboard.press('Enter');
      await page.waitForChanges();

      await expect(page.getByRole('button', { name: 'First', expanded: true })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3, name: 'First' })).toBeVisible();
    });

    test('should not expose the header as a heading when the heading level is not set', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group>
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('button', { name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading')).toHaveCount(0);
    });

    test('should update the heading level when it changes on the group', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group>
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      const accordionGroup = page.locator('ion-accordion-group');

      await accordionGroup.evaluate((el: HTMLIonAccordionGroupElement) => {
        el.headingLevel = 2;
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 2, name: 'First' })).toBeVisible();

      await accordionGroup.evaluate((el: HTMLIonAccordionGroupElement) => {
        el.headingLevel = 4;
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 4, name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);

      await accordionGroup.evaluate((el: HTMLIonAccordionGroupElement) => {
        el.headingLevel = undefined;
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading')).toHaveCount(0);
    });

    test('should not expose the header as a heading when the heading level attribute is removed', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="3">
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 3, name: 'First' })).toBeVisible();

      /**
       * Removing the attribute sets the heading level to `null`
       * rather than `undefined`.
       */
      await page.locator('ion-accordion-group').evaluate((el: HTMLIonAccordionGroupElement) => {
        el.removeAttribute('heading-level');
      });
      await page.waitForChanges();

      await expect(page.getByRole('button', { name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading')).toHaveCount(0);
    });

    test('should not expose the header as a heading and should warn when the heading level is invalid', async ({
      page,
    }) => {
      const warnings: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'warning') {
          warnings.push(msg.text());
        }
      });

      await page.setContent(
        `
        <ion-accordion-group heading-level="7">
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('button', { name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading')).toHaveCount(0);

      expect(warnings.some((warning) => warning.includes('The heading level must be a whole number from 1 to 6'))).toBe(
        true
      );
    });

    test('should use the heading level of the closest group for nested accordions', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="2" value="outer">
          <ion-accordion value="outer">
            <ion-item slot="header">
              <ion-label>Outer</ion-label>
            </ion-item>
            <div slot="content">
              <ion-accordion-group heading-level="3">
                <ion-accordion>
                  <ion-item slot="header">
                    <ion-label>Inner</ion-label>
                  </ion-item>
                  <div slot="content">Content</div>
                </ion-accordion>
              </ion-accordion-group>
            </div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 2, name: 'Outer' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3, name: 'Inner' })).toBeVisible();
    });

    test('should update the heading levels of nested groups independently', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group id="outer" heading-level="2" value="outer">
          <ion-accordion value="outer">
            <ion-item slot="header">
              <ion-label>Outer</ion-label>
            </ion-item>
            <div slot="content">
              <ion-accordion-group id="inner" heading-level="3">
                <ion-accordion>
                  <ion-item slot="header">
                    <ion-label>Inner</ion-label>
                  </ion-item>
                  <div slot="content">Content</div>
                </ion-accordion>
              </ion-accordion-group>
            </div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await page.locator('#outer').evaluate((el: HTMLIonAccordionGroupElement) => {
        el.headingLevel = 4;
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 4, name: 'Outer' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3, name: 'Inner' })).toBeVisible();

      await page.locator('#inner').evaluate((el: HTMLIonAccordionGroupElement) => {
        el.headingLevel = 5;
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 4, name: 'Outer' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 5, name: 'Inner' })).toBeVisible();
    });

    test('should not expose the headers of a nested group without a heading level as headings', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="2" value="outer">
          <ion-accordion value="outer">
            <ion-item slot="header">
              <ion-label>Outer</ion-label>
            </ion-item>
            <div slot="content">
              <ion-accordion-group>
                <ion-accordion>
                  <ion-item slot="header">
                    <ion-label>Inner</ion-label>
                  </ion-item>
                  <div slot="content">Content</div>
                </ion-accordion>
              </ion-accordion-group>
            </div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 2, name: 'Outer' })).toBeVisible();

      /**
       * A nested group does not inherit the heading level of the
       * group that contains it.
       */
      await expect(page.getByRole('button', { name: 'Inner' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Inner' })).toHaveCount(0);
    });

    test('should use the heading level of the new group when an accordion is moved', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group id="level-three" heading-level="3">
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
        <ion-accordion-group id="no-level"></ion-accordion-group>
        <ion-accordion-group id="level-four" heading-level="4"></ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 3, name: 'First' })).toBeVisible();

      await page.evaluate(() => {
        const accordion = document.querySelector('ion-accordion')!;
        document.querySelector('#no-level')!.appendChild(accordion);
      });
      await page.waitForChanges();

      await expect(page.getByRole('button', { name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading')).toHaveCount(0);

      await page.evaluate(() => {
        const accordion = document.querySelector('ion-accordion')!;
        document.querySelector('#level-four')!.appendChild(accordion);
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 4, name: 'First' })).toBeVisible();
    });

    test('should use the current heading level when an accordion is reattached to the same group', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="3">
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 3, name: 'First' })).toBeVisible();

      /**
       * The heading level changes while the accordion is detached,
       * so the accordion only picks it up when it is reattached.
       */
      await page.evaluate(() => {
        const group = document.querySelector('ion-accordion-group')!;
        const accordion = group.querySelector('ion-accordion')!;
        accordion.remove();
        group.headingLevel = 4;
        group.appendChild(accordion);
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 4, name: 'First' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3 })).toHaveCount(0);
    });

    test('should apply the heading level to accordions added after the group loads', async ({ page }) => {
      await page.setContent(
        `
        <ion-accordion-group heading-level="3">
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>First</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        </ion-accordion-group>
      `,
        config
      );

      await expect(page.getByRole('heading', { level: 3, name: 'First' })).toBeVisible();

      await page.locator('ion-accordion-group').evaluate((el: HTMLIonAccordionGroupElement) => {
        el.insertAdjacentHTML(
          'beforeend',
          `
          <ion-accordion>
            <ion-item slot="header">
              <ion-label>Second</ion-label>
            </ion-item>
            <div slot="content">Content</div>
          </ion-accordion>
        `
        );
      });
      await page.waitForChanges();

      await expect(page.getByRole('heading', { level: 3, name: 'Second' })).toBeVisible();
    });
  });
});
